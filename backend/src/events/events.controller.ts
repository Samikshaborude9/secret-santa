import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { EventStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsISO8601, IsInt, IsOptional, IsString, Length, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { AccessService, CircleAdminGuard, CircleMemberGuard } from '../common/access.service';
import { CurrentUser } from '../common/decorators';
import { fail } from '../common/http-exception.filter';
import { PrismaService } from '../common/prisma.service';
import { emailHtml, escapeHtml, MailService } from '../mail/mail.service';
import { assertTimezone, defaultRevealAt, EventsService } from './events.service';

class CreateEventDto {
  @IsString() @MinLength(2) @MaxLength(80) title: string;
  @IsOptional() @IsInt() @Min(0) @Max(1_000_000) budgetMin?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1_000_000) budgetMax?: number;
  @IsOptional() @IsString() @Length(3, 3) currency?: string;
  @IsISO8601() joinDeadline: string;
  @IsOptional() @IsISO8601() exchangeDate?: string;
  @IsOptional() @IsISO8601() revealAt?: string;
  @IsOptional() @IsString() @MaxLength(60) timezone?: string;
  @IsOptional() @IsBoolean() allowEarlyReveal?: boolean;
}
class UpdateEventDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(80) title?: string;
  @IsOptional() @IsInt() @Min(0) @Max(1_000_000) budgetMin?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1_000_000) budgetMax?: number;
  @IsOptional() @IsString() @Length(3, 3) currency?: string;
  @IsOptional() @IsISO8601() joinDeadline?: string;
  @IsOptional() @IsISO8601() exchangeDate?: string;
  @IsOptional() @IsISO8601() revealAt?: string;
  @IsOptional() @IsString() @MaxLength(60) timezone?: string;
  @IsOptional() @IsBoolean() allowEarlyReveal?: boolean;
}
class PairDto {
  @IsArray() @ArrayMaxSize(2) @IsString({ each: true }) pair: string[];
}
class ExclusionsDto {
  @IsArray() @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => PairDto) pairs: PairDto[];
}

@Controller()
export class EventsController {
  constructor(private prisma: PrismaService, private access: AccessService, private svc: EventsService, private mail: MailService) {}

  @UseGuards(CircleAdminGuard)
  @Post('circles/:id/events')
  async create(@Param('id') circleId: string, @CurrentUser() userId: string, @Body() dto: CreateEventDto) {
    const timezone = dto.timezone ?? 'Asia/Kolkata';
    assertTimezone(timezone);
    if (dto.budgetMin != null && dto.budgetMax != null && dto.budgetMin > dto.budgetMax) throw fail(400, 'BAD_BUDGET', 'The minimum budget is higher than the maximum.');
    const joinDeadline = new Date(dto.joinDeadline);
    const revealAt = dto.revealAt ? new Date(dto.revealAt) : defaultRevealAt(timezone);
    if (revealAt < joinDeadline) throw fail(400, 'BAD_DATES', 'The reveal must come after the join deadline.');
    const event = await this.prisma.secretSantaEvent.create({
      data: {
        circleId, title: dto.title.trim(),
        budgetMin: dto.budgetMin, budgetMax: dto.budgetMax, currency: (dto.currency ?? 'INR').toUpperCase(),
        joinDeadline, exchangeDate: dto.exchangeDate ? new Date(dto.exchangeDate) : null,
        revealAt, timezone, allowEarlyReveal: dto.allowEarlyReveal ?? false, createdById: userId,
      },
    });
    return this.svc.viewOne(event, userId);
  }

  @UseGuards(CircleMemberGuard)
  @Get('circles/:id/events')
  async listForCircle(@Param('id') circleId: string, @CurrentUser() userId: string) {
    const events = await this.prisma.secretSantaEvent.findMany({ where: { circleId }, orderBy: { createdAt: 'desc' } });
    // Drafts are visible to admins only.
    const views = await this.svc.viewMany(events, userId);
    return views.filter((v) => v.status !== EventStatus.DRAFT || v.isAdmin);
  }

  /** Every gift exchange across the circles I belong to (dashboard). */
  @Get('me/events')
  async mine(@CurrentUser() userId: string) {
    const events = await this.prisma.secretSantaEvent.findMany({
      where: { circle: { members: { some: { userId } } } },
      orderBy: { revealAt: 'asc' },
    });
    const views = await this.svc.viewMany(events, userId);
    return views.filter((v) => v.status !== EventStatus.DRAFT || v.isAdmin);
  }

  @Get('events/:eid')
  async get(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const { event, isAdmin } = await this.access.loadEvent(eid, userId);
    if (event.status === EventStatus.DRAFT && !isAdmin) throw fail(404, 'NOT_FOUND', 'We could not find that gift exchange.');
    return this.svc.viewOne(event, userId);
  }

  @Patch('events/:eid')
  async update(@Param('eid') eid: string, @CurrentUser() userId: string, @Body() dto: UpdateEventDto) {
    const { event } = await this.access.requireEventAdmin(eid, userId);
    this.svc.assertEditable(event);
    if (dto.timezone) assertTimezone(dto.timezone);
    const joinDeadline = dto.joinDeadline ? new Date(dto.joinDeadline) : event.joinDeadline;
    const revealAt = dto.revealAt ? new Date(dto.revealAt) : event.revealAt;
    if (revealAt < joinDeadline) throw fail(400, 'BAD_DATES', 'The reveal must come after the join deadline.');
    const min = dto.budgetMin ?? event.budgetMin, max = dto.budgetMax ?? event.budgetMax;
    if (min != null && max != null && min > max) throw fail(400, 'BAD_BUDGET', 'The minimum budget is higher than the maximum.');
    const updated = await this.prisma.secretSantaEvent.update({
      where: { id: eid },
      data: {
        title: dto.title?.trim(), budgetMin: dto.budgetMin, budgetMax: dto.budgetMax, currency: dto.currency?.toUpperCase(),
        joinDeadline, revealAt, timezone: dto.timezone, allowEarlyReveal: dto.allowEarlyReveal,
        exchangeDate: dto.exchangeDate ? new Date(dto.exchangeDate) : undefined,
      },
    });
    return this.svc.viewOne(updated, userId);
  }

  @Delete('events/:eid')
  @HttpCode(200)
  async remove(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const { event } = await this.access.requireEventAdmin(eid, userId);
    this.svc.assertEditable(event);
    await this.prisma.secretSantaEvent.delete({ where: { id: eid } });
    return { ok: true };
  }

  @Post('events/:eid/open')
  @HttpCode(200)
  async open(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const { event } = await this.access.requireEventAdmin(eid, userId);
    if (event.status !== EventStatus.DRAFT) throw fail(409, 'ALREADY_OPEN', 'This gift exchange is already open.');
    const updated = await this.prisma.secretSantaEvent.update({ where: { id: eid }, data: { status: EventStatus.OPEN } });
    // Tell eligible members (fire-and-forget).
    const [ids, circle] = await Promise.all([this.svc.eligibleUserIds(updated), this.prisma.circle.findUniqueOrThrow({ where: { id: updated.circleId } })]);
    const users = await this.prisma.user.findMany({ where: { id: { in: ids.filter((i) => i !== userId) } } });
    const url = `${process.env.WEB_ORIGIN ?? 'http://localhost:5173'}/app/events/${eid}`;
    for (const u of users)
      void this.mail.send(u.email, `${updated.title} is open: join the gift exchange`, emailHtml({
        title: updated.title,
        body: `<p>A Secret Santa is starting in <b>${escapeHtml(circle.name)}</b>. Join before ${updated.joinDeadline.toDateString()}.</p>`,
        cta: { label: 'Join the fun', url },
      }));
    return this.svc.viewOne(updated, userId);
  }

  @Post('events/:eid/join')
  @HttpCode(200)
  async join(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const { event } = await this.access.loadEvent(eid, userId);
    if (event.status !== EventStatus.OPEN) throw fail(409, 'NOT_OPEN', 'This gift exchange is not open for joining.');
    if (event.joinDeadline < new Date()) throw fail(409, 'DEADLINE_PASSED', 'The join deadline has passed.');
    await this.prisma.participant.upsert({
      where: { eventId_userId: { eventId: eid, userId } },
      create: { eventId: eid, userId, confirmedAt: new Date() },
      update: { confirmedAt: new Date() },
    });
    return this.svc.viewOne(event, userId);
  }

  @Post('events/:eid/leave')
  @HttpCode(200)
  async leave(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const { event } = await this.access.loadEvent(eid, userId);
    if (event.status !== EventStatus.OPEN) throw fail(409, 'LOCKED', 'You can only leave before the draw.');
    await this.prisma.participant.deleteMany({ where: { eventId: eid, userId } });
    return this.svc.viewOne(event, userId);
  }

  /** Participant list: status flags only, never pairs. `opened` is for organisers. */
  @Get('events/:eid/participants')
  async participants(@Param('eid') eid: string, @CurrentUser() userId: string) {
    const { event, isAdmin } = await this.access.loadEvent(eid, userId);
    const ps = await this.prisma.participant.findMany({ where: { eventId: eid }, include: { user: true }, orderBy: { createdAt: 'asc' } });
    return ps.map((p) => ({
      participantId: p.id,
      userId: p.userId,
      name: p.user.name,
      avatarUrl: p.user.avatarUrl,
      confirmed: !!p.confirmedAt,
      ...(isAdmin && event.status !== EventStatus.OPEN ? { opened: !!p.openedAt } : {}),
    }));
  }

  // ---- "don't match" pairs (couples etc.) — organiser only ----
  @Get('events/:eid/exclusions')
  async getExclusions(@Param('eid') eid: string, @CurrentUser() userId: string) {
    await this.access.requireEventAdmin(eid, userId);
    const rows = await this.prisma.exclusion.findMany({ where: { eventId: eid } });
    return { pairs: rows.map((r) => [r.participantAId, r.participantBId]) };
  }

  @Put('events/:eid/exclusions')
  async setExclusions(@Param('eid') eid: string, @CurrentUser() userId: string, @Body() dto: ExclusionsDto) {
    const { event } = await this.access.requireEventAdmin(eid, userId);
    if (event.status !== EventStatus.OPEN) throw fail(409, 'EVENT_LOCKED', 'Exclusions can only be set while the exchange is open.');
    const ps = new Set((await this.prisma.participant.findMany({ where: { eventId: eid }, select: { id: true } })).map((p) => p.id));
    const seen = new Set<string>();
    const data = dto.pairs.flatMap(({ pair }) => {
      if (pair.length !== 2 || pair[0] === pair[1] || !ps.has(pair[0]) || !ps.has(pair[1])) throw fail(400, 'BAD_PAIR', 'Each pair needs two different participants.');
      const [a, b] = [...pair].sort();
      const key = `${a}|${b}`;
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ eventId: eid, participantAId: a, participantBId: b }];
    });
    await this.prisma.$transaction([this.prisma.exclusion.deleteMany({ where: { eventId: eid } }), this.prisma.exclusion.createMany({ data })]);
    return { pairs: data.map((d) => [d.participantAId, d.participantBId]) };
  }
}
