import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { EventStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { emailHtml, escapeHtml, MailService } from '../mail/mail.service';

const web = () => process.env.WEB_ORIGIN ?? 'http://localhost:5173';

@Injectable()
export class SchedulerService {
  private log = new Logger('Scheduler');
  constructor(private prisma: PrismaService, private mail: MailService) {}

  /**
   * Reveal day. The reveal endpoint is time-based (never depends on this job);
   * this only flips status and sends the "your Santa is ready" email — exactly once.
   */
  @Cron('*/5 * * * *')
  async revealDay() {
    const due = await this.prisma.secretSantaEvent.findMany({
      where: { status: { in: [EventStatus.MATCHED, EventStatus.REVEALED] }, revealAt: { lte: new Date() }, revealNotifiedAt: null },
      select: { id: true },
    });
    for (const { id } of due) {
      // Atomic claim: only one run (or instance) can win.
      const claim = await this.prisma.secretSantaEvent.updateMany({
        where: { id, revealNotifiedAt: null },
        data: { revealNotifiedAt: new Date(), status: EventStatus.REVEALED },
      });
      if (!claim.count) continue;
      const event = await this.prisma.secretSantaEvent.findUniqueOrThrow({ where: { id } });
      const ps = await this.prisma.participant.findMany({ where: { eventId: id }, include: { user: true } });
      const assigned = new Set((await this.prisma.assignment.findMany({ where: { eventId: id }, select: { recipientId: true } })).map((a) => a.recipientId));
      for (const p of ps.filter((x) => assigned.has(x.id)))
        // No name in the email: they must open the app to see it.
        void this.mail.send(p.user.email, 'Merry Christmas! Your Secret Santa is ready to be revealed 🎄', emailHtml({
          title: 'Who was your Secret Santa?',
          body: `<p>The wait is over for <b>${escapeHtml(event.title)}</b>. Open the app to flip the card and find out who has been spoiling you.</p>`,
          cta: { label: 'Reveal my Santa', url: `${web()}/app/events/${id}/reveal` },
        }));
      this.log.log(`Reveal emails queued for event ${id} (${ps.length} participants)`);
    }
  }

  /** One reminder, ~3 days before the join deadline, to eligible people who haven't joined. */
  @Cron('*/30 * * * *')
  async joinReminders() {
    const soon = new Date(Date.now() + 3 * 864e5);
    const events = await this.prisma.secretSantaEvent.findMany({
      where: { status: EventStatus.OPEN, reminderSentAt: null, joinDeadline: { gt: new Date(), lte: soon } },
    });
    for (const e of events) {
      const claim = await this.prisma.secretSantaEvent.updateMany({ where: { id: e.id, reminderSentAt: null }, data: { reminderSentAt: new Date() } });
      if (!claim.count) continue;
      const eligible = (await this.prisma.circleMember.findMany({ where: { circleId: e.circleId } })).map((m) => m.userId);
      const joined = new Set((await this.prisma.participant.findMany({ where: { eventId: e.id } })).map((p) => p.userId));
      const users = await this.prisma.user.findMany({ where: { id: { in: eligible.filter((u) => !joined.has(u)) }, remindersOn: true } });
      for (const u of users)
        void this.mail.send(u.email, `Last call: join ${e.title} 🎁`, emailHtml({
          title: 'Santa is waiting for you!',
          body: `<p>The draw for <b>${escapeHtml(e.title)}</b> happens soon. Join before <b>${e.joinDeadline.toDateString()}</b>.</p>`,
          cta: { label: 'Join now', url: `${web()}/app/events/${e.id}` },
        }));
    }
  }
}
