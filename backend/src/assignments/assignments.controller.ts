import { Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { EventStatus } from '@prisma/client';
import { AccessService } from '../common/access.service';
import { CurrentUser } from '../common/decorators';
import { fail } from '../common/http-exception.filter';
import { PrismaService } from '../common/prisma.service';
import { emailHtml, MailService } from '../mail/mail.service';
import { matchParticipants, MatchImpossibleError } from './matching';

/**
 * PRIVACY CONTRACT
 *  - Only the giver can learn their recipient (via their own participant row, never a client id).
 *  - No response here ever includes a giver, and admins never see pairs.
 */
@Controller('events/:eid')
export class AssignmentsController {
  constructor(private prisma: PrismaService, private access: AccessService, private mail: MailService) {}

  private async runMatch(eid: string, event: { title: string }) {
    const [participants, exclusions] = await Promise.all([
      this.prisma.participant.findMany({ where: { eventId: eid, confirmedAt: { not: null } }, include: { user: true } }),
      this.prisma.exclusion.findMany({ where: { eventId: eid } }),
    ]);
    if (participants.length < 3) throw fail(400, 'NOT_ENOUGH_HELPERS', 'Santa needs at least 3 helpers who have joined.');
    let map: Map<string, string>;
    try {
      map = matchParticipants(participants.map((p) => p.id), exclusions.map((e) => [e.participantAId, e.participantBId]));
    } catch (e) {
      if (e instanceof MatchImpossibleError) throw fail(409, 'MATCH_IMPOSSIBLE', 'The elves could not find a fair draw with those "do not match" pairs. Try removing one.');
      throw e;
    }
    // Unconfirmed sign-ups are not part of the draw.
    await this.prisma.$transaction([
      this.prisma.participant.deleteMany({ where: { eventId: eid, confirmedAt: null } }),
      this.prisma.assignment.createMany({ data: [...map].map(([giverId, recipientId]) => ({ eventId: eid, giverId, recipientId })) }),
      this.prisma.secretSantaEvent.update({ where: { id: eid }, data: { status: EventStatus.MATCHED, matchedAt: new Date() } }),
    ]);
    const url = `${process.env.WEB_ORIGIN ?? 'http://localhost:5173'}/app/events/${eid}/unwrap`;
    for (const p of participants)
      // The email deliberately contains NO name.
      void this.mail.send(p.user.email, 'Your Secret Santa surprise is ready! 🎁', emailHtml({
        title: 'Your Secret Santa surprise is ready!',
        body: `<p>The elves have finished the draw for <b>${event.title.replace(/</g, '&lt;')}</b>. Tap below to unwrap who you're gifting. Shh, keep it secret!</p>`,
        cta: { label: 'Unwrap your gift', url },
      }));
    return { matchedCount: map.size };
  }

  @Post('match')
  @HttpCode(200)
  async match(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const { event } = await this.access.requireEventAdmin(eid, userId);
    if (event.status === EventStatus.MATCHED || event.status === EventStatus.REVEALED) throw fail(409, 'ALREADY_MATCHED', 'The draw has already happened.');
    if (event.status !== EventStatus.OPEN) throw fail(409, 'NOT_OPEN', 'Open the exchange first so people can join.');
    return this.runMatch(eid, event); // response: count only, never pairs
  }

  /** Re-draw — only while nobody has unwrapped yet and the reveal hasn't happened. */
  @Post('rematch')
  @HttpCode(200)
  async rematch(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const { event } = await this.access.requireEventAdmin(eid, userId);
    if (event.status !== EventStatus.MATCHED) throw fail(409, 'NOT_MATCHED', 'There is no draw to redo.');
    const opened = await this.prisma.participant.count({ where: { eventId: eid, openedAt: { not: null } } });
    if (opened > 0) throw fail(409, 'REMATCH_LOCKED', 'Someone has already unwrapped their gift, so the draw is final.');
    await this.prisma.$transaction([
      this.prisma.assignment.deleteMany({ where: { eventId: eid } }),
      this.prisma.secretSantaEvent.update({ where: { id: eid }, data: { status: EventStatus.OPEN, matchedAt: null } }),
    ]);
    return this.runMatch(eid, event);
  }

  /** Coarse status only — no names. */
  @Get('my-assignment/status')
  async status(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const { event } = await this.access.loadEvent(eid, userId);
    const p = await this.prisma.participant.findUnique({ where: { eventId_userId: { eventId: eid, userId } } });
    if (!p) return { joined: false, matched: false, opened: false };
    const a = await this.prisma.assignment.findUnique({ where: { eventId_giverId: { eventId: event.id, giverId: p.id } }, select: { id: true } });
    return { joined: true, matched: !!a, opened: !!p.openedAt };
  }

  private async recipientFor(eid: string, userId: string) {
    const { event } = await this.access.loadEvent(eid, userId);
    if (event.status !== EventStatus.MATCHED && event.status !== EventStatus.REVEALED) throw fail(409, 'NOT_MATCHED', 'The draw has not happened yet.');
    const me = await this.access.myParticipant(eid, userId);
    const a = await this.prisma.assignment.findUnique({ where: { eventId_giverId: { eventId: eid, giverId: me.id } } });
    if (!a) throw fail(404, 'NO_ASSIGNMENT', 'You were not part of this draw.');
    const rp = await this.prisma.participant.findUnique({ where: { id: a.recipientId }, include: { user: true } });
    if (!rp) throw fail(409, 'RECIPIENT_GONE', 'Your person has left. Please contact the organiser.');
    const wishlist = await this.prisma.wishlistItem.findMany({
      where: { userId: rp.userId }, orderBy: { createdAt: 'asc' }, select: { id: true, kind: true, text: true, url: true },
    });
    return { me, recipient: { participantId: rp.id, name: rp.user.name, avatarUrl: rp.user.avatarUrl }, wishlist };
  }

  /** The unwrap: reveals ONLY the caller's own recipient, and records that they opened it. */
  @Post('my-assignment/unwrap')
  @HttpCode(200)
  async unwrap(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const r = await this.recipientFor(eid, userId);
    if (!r.me.openedAt) await this.prisma.participant.update({ where: { id: r.me.id }, data: { openedAt: new Date() } });
    return { recipient: r.recipient, wishlist: r.wishlist };
  }

  /** Same payload, but only after the caller has unwrapped. */
  @Get('my-assignment')
  async mine(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const r = await this.recipientFor(eid, userId);
    if (!r.me.openedAt) throw fail(403, 'NOT_UNWRAPPED', 'Unwrap your gift first!');
    return { recipient: r.recipient, wishlist: r.wishlist };
  }

  @Get('my-recipient/wishlist')
  async recipientWishlist(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const r = await this.recipientFor(eid, userId);
    if (!r.me.openedAt) throw fail(403, 'NOT_UNWRAPPED', 'Unwrap your gift first!');
    return r.wishlist;
  }
}
