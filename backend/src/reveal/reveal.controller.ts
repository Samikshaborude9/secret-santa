import { Body, Controller, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { EventStatus } from '@prisma/client';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AccessService } from '../common/access.service';
import { CurrentUser } from '../common/decorators';
import { fail } from '../common/http-exception.filter';
import { PrismaService } from '../common/prisma.service';
import { emailHtml, escapeHtml, MailService } from '../mail/mail.service';

class GuessDto {
  @IsString() guessedParticipantId: string;
}
class NoteDto {
  @IsString() @MinLength(1) @MaxLength(280) body: string;
}
class ThankDto {
  @IsOptional() @IsString() @MaxLength(200) message?: string;
}

@Controller('events/:eid')
export class RevealController {
  constructor(private prisma: PrismaService, private access: AccessService, private mail: MailService) {}

  private beforeReveal(event: { revealAt: Date }) {
    if (new Date() >= event.revealAt) throw fail(409, 'REVEAL_PASSED', 'The big reveal has already happened.');
  }

  // ---------- guess your Santa (private to the guesser) ----------
  @Get('my-guess')
  async getGuess(@Param('eid') eid: string, @CurrentUser() userId: string) {
    await this.access.loadEvent(eid, userId);
    const me = await this.access.myParticipant(eid, userId);
    const g = await this.prisma.guess.findUnique({ where: { eventId_participantId: { eventId: eid, participantId: me.id } } });
    return { guessedParticipantId: g?.guessedParticipantId ?? null };
  }

  @Put('my-guess')
  async setGuess(@Param('eid') eid: string, @CurrentUser() userId: string, @Body() dto: GuessDto) {
    const { event } = await this.access.loadEvent(eid, userId);
    if (event.status !== EventStatus.MATCHED) throw fail(409, 'NOT_MATCHED', 'Guessing opens once the draw is done.');
    this.beforeReveal(event);
    const me = await this.access.myParticipant(eid, userId);
    if (dto.guessedParticipantId === me.id) throw fail(400, 'BAD_GUESS', "It can't be you!");
    const target = await this.prisma.participant.findFirst({ where: { id: dto.guessedParticipantId, eventId: eid } });
    if (!target) throw fail(400, 'BAD_GUESS', 'That person is not in this exchange.');
    await this.prisma.guess.upsert({
      where: { eventId_participantId: { eventId: eid, participantId: me.id } },
      create: { eventId: eid, participantId: me.id, guessedParticipantId: target.id },
      update: { guessedParticipantId: target.id },
    });
    return { guessedParticipantId: target.id };
  }

  // ---------- anonymous note from the giver ----------
  @Get('my-gift-note')
  async getNote(@Param('eid') eid: string, @CurrentUser() userId: string) {
    await this.access.loadEvent(eid, userId);
    const me = await this.access.myParticipant(eid, userId);
    const n = await this.prisma.giftNote.findUnique({ where: { eventId_giverId: { eventId: eid, giverId: me.id } } });
    return { body: n?.body ?? null };
  }

  @Put('my-gift-note')
  async setNote(@Param('eid') eid: string, @CurrentUser() userId: string, @Body() dto: NoteDto) {
    const { event } = await this.access.loadEvent(eid, userId);
    if (event.status !== EventStatus.MATCHED) throw fail(409, 'NOT_MATCHED', 'Notes open once the draw is done.');
    this.beforeReveal(event);
    const me = await this.access.myParticipant(eid, userId);
    const mine = await this.prisma.assignment.findUnique({ where: { eventId_giverId: { eventId: eid, giverId: me.id } } });
    if (!mine) throw fail(403, 'NO_ASSIGNMENT', 'You are not gifting anyone in this exchange.');
    await this.prisma.giftNote.upsert({
      where: { eventId_giverId: { eventId: eid, giverId: me.id } },
      create: { eventId: eid, giverId: me.id, body: dto.body },
      update: { body: dto.body },
    });
    return { body: dto.body };
  }

  // ---------- THE REVEAL ----------
  /**
   * Before `revealAt` this returns 403 with NO giver data (only the unlock time).
   * Timing is decided here, on the server clock, never by the browser.
   * After it, returns ONLY the caller's own Santa.
   */
  @Get('reveal')
  async reveal(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const { event } = await this.access.loadEvent(eid, userId);
    if (new Date() < event.revealAt) {
      throw fail(403, 'REVEAL_LOCKED', 'Your Secret Santa is still a secret. Patience, elf!', { revealAt: event.revealAt });
    }
    if (event.status !== EventStatus.MATCHED && event.status !== EventStatus.REVEALED) throw fail(409, 'NOT_MATCHED', 'There was no draw for this exchange.');
    if (event.status === EventStatus.MATCHED)
      await this.prisma.secretSantaEvent.updateMany({ where: { id: eid, status: EventStatus.MATCHED }, data: { status: EventStatus.REVEALED } });

    const me = await this.access.myParticipant(eid, userId);
    const a = await this.prisma.assignment.findUnique({ where: { eventId_recipientId: { eventId: eid, recipientId: me.id } } });
    if (!a) throw fail(404, 'NO_ASSIGNMENT', 'Nobody was assigned to gift you in this exchange.');

    const [giver, guess, note, participants] = await Promise.all([
      this.prisma.participant.findUnique({ where: { id: a.giverId }, include: { user: true } }),
      this.prisma.guess.findUnique({ where: { eventId_participantId: { eventId: eid, participantId: me.id } } }),
      this.prisma.giftNote.findUnique({ where: { eventId_giverId: { eventId: eid, giverId: a.giverId } } }),
      this.prisma.participant.findMany({ where: { eventId: eid }, include: { user: { select: { name: true, avatarUrl: true } } } }),
    ]);
    if (!me.revealOpenedAt) await this.prisma.participant.update({ where: { id: me.id }, data: { revealOpenedAt: new Date() } });

    const guessed = guess ? participants.find((p) => p.id === guess.guessedParticipantId) : null;
    return {
      giver: giver ? { name: giver.user.name, avatarUrl: giver.user.avatarUrl } : { name: 'A mystery elf', avatarUrl: null },
      guess: guessed ? { guessedName: guessed.user.name, correct: guessed.id === a.giverId } : null,
      note: note?.body ?? null,
    };
  }

  /** Say thanks: the giver gets an email. Only the person who was gifted can send it. */
  @Post('reveal/thank')
  @HttpCode(200)
  async thank(@Param('eid') eid: string, @CurrentUser() userId: string, @Body() dto: ThankDto) {
    const { event } = await this.access.loadEvent(eid, userId);
    if (new Date() < event.revealAt) throw fail(403, 'REVEAL_LOCKED', 'Wait for the reveal first!');
    const me = await this.access.myParticipant(eid, userId);
    const a = await this.prisma.assignment.findUnique({ where: { eventId_recipientId: { eventId: eid, recipientId: me.id } } });
    if (!a) throw fail(404, 'NO_ASSIGNMENT', 'Nobody was assigned to gift you.');
    const [giver, sender] = await Promise.all([
      this.prisma.participant.findUnique({ where: { id: a.giverId }, include: { user: true } }),
      this.prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    ]);
    if (giver)
      void this.mail.send(giver.user.email, `${sender.name} says thank you! 💌`, emailHtml({
        title: 'You got a thank-you!',
        body: `<p><b>${escapeHtml(sender.name)}</b> loved your gift for <b>${escapeHtml(event.title)}</b>.</p>${dto.message ? `<p style="font-style:italic">“${escapeHtml(dto.message)}”</p>` : ''}`,
      }));
    return { ok: true };
  }

  /** Optional organiser shortcut, only when the event was created with allowEarlyReveal. */
  @Post('admin/reveal-now')
  @HttpCode(200)
  async revealNow(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const { event } = await this.access.requireEventAdmin(eid, userId);
    if (!event.allowEarlyReveal) throw fail(403, 'EARLY_REVEAL_OFF', 'Early reveal was not enabled for this exchange.');
    if (event.status !== EventStatus.MATCHED) throw fail(409, 'NOT_MATCHED', 'There is nothing to reveal yet.');
    await this.prisma.secretSantaEvent.update({ where: { id: eid }, data: { revealAt: new Date() } });
    return { ok: true };
  }
}
