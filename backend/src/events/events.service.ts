import { Injectable } from '@nestjs/common';
import { EventStatus, SecretSantaEvent } from '@prisma/client';
import { DateTime, IANAZone } from 'luxon';
import { AccessService } from '../common/access.service';
import { fail } from '../common/http-exception.filter';
import { PrismaService } from '../common/prisma.service';

/** 25 Dec 00:00 in the given zone — this year, or next year if this year's has passed. */
export function defaultRevealAt(timezone: string, now = DateTime.now()): Date {
  const zoned = now.setZone(timezone);
  let t = DateTime.fromObject({ year: zoned.year, month: 12, day: 25 }, { zone: timezone });
  if (t <= zoned) t = t.plus({ years: 1 });
  return t.toJSDate();
}

export function assertTimezone(tz: string) {
  if (!IANAZone.isValidZone(tz)) throw fail(400, 'BAD_TIMEZONE', 'That time zone is not recognised.');
}

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService, private access: AccessService) {}

  /**
   * Shape events for the viewer. NOTE: contains NO pair data — only the viewer's own
   * coarse status (matched / opened) and aggregate counts.
   */
  async viewMany(events: SecretSantaEvent[], userId: string) {
    if (!events.length) return [];
    const ids = events.map((e) => e.id);
    const circleIds = [...new Set(events.map((e) => e.circleId))];
    const [roles, mine, totals, confirmed, circles] = await Promise.all([
      this.prisma.circleMember.findMany({ where: { userId, circleId: { in: circleIds } } }),
      this.prisma.participant.findMany({ where: { userId, eventId: { in: ids } } }),
      this.prisma.participant.groupBy({ by: ['eventId'], where: { eventId: { in: ids } }, _count: { _all: true } }),
      this.prisma.participant.groupBy({ by: ['eventId'], where: { eventId: { in: ids }, confirmedAt: { not: null } }, _count: { _all: true } }),
      this.prisma.circle.findMany({ where: { id: { in: circleIds } }, select: { id: true, name: true, type: true } }),
    ]);
    const myAssign = await this.prisma.assignment.findMany({
      where: { eventId: { in: ids }, giverId: { in: mine.map((p) => p.id) } },
      select: { giverId: true },
    });
    const assigned = new Set(myAssign.map((a) => a.giverId));

    return events.map((e) => {
      const role = roles.find((r) => r.circleId === e.circleId)?.role;
      const p = mine.find((x) => x.eventId === e.id);
      const circle = circles.find((c) => c.id === e.circleId);
      return {
        id: e.id,
        circleId: e.circleId,
        circleName: circle?.name,
        title: e.title,
        budgetMin: e.budgetMin,
        budgetMax: e.budgetMax,
        currency: e.currency,
        joinDeadline: e.joinDeadline,
        exchangeDate: e.exchangeDate,
        revealAt: e.revealAt,
        timezone: e.timezone,
        status: e.status,
        matchedAt: e.matchedAt,
        allowEarlyReveal: e.allowEarlyReveal,
        isAdmin: !!role && (this.access.isAdminRole(role) || e.createdById === userId),
        counts: {
          participants: totals.find((t) => t.eventId === e.id)?._count._all ?? 0,
          confirmed: confirmed.find((t) => t.eventId === e.id)?._count._all ?? 0,
        },
        me: {
          joined: !!p,
          confirmed: !!p?.confirmedAt,
          matched: !!p && assigned.has(p.id),
          opened: !!p?.openedAt,
          revealOpened: !!p?.revealOpenedAt,
        },
      };
    });
  }

  async viewOne(e: SecretSantaEvent, userId: string) {
    return (await this.viewMany([e], userId))[0];
  }

  /** Users who may join an event: everyone in the circle. */
  async eligibleUserIds(e: SecretSantaEvent): Promise<string[]> {
    return (await this.prisma.circleMember.findMany({ where: { circleId: e.circleId } })).map((m) => m.userId);
  }

  assertEditable(e: SecretSantaEvent) {
    if (e.status !== EventStatus.DRAFT && e.status !== EventStatus.OPEN)
      throw fail(409, 'EVENT_LOCKED', 'This gift exchange has already been matched, so it cannot be changed.');
  }
}
