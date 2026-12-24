import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { MemberRole, SecretSantaEvent } from '@prisma/client';
import { fail } from './http-exception.filter';
import { PrismaService } from './prisma.service';

const ADMIN_ROLES: MemberRole[] = [MemberRole.OWNER, MemberRole.ADMIN];

@Injectable()
export class AccessService {
  constructor(private prisma: PrismaService) {}

  /** Role of the user in the circle, or null. */
  async circleRole(circleId: string, userId: string): Promise<MemberRole | null> {
    const m = await this.prisma.circleMember.findUnique({ where: { circleId_userId: { circleId, userId } } });
    return m?.role ?? null;
  }

  /** 404 (not 403) for non-members so circle existence is not leaked. */
  async requireMember(circleId: string, userId: string): Promise<MemberRole> {
    const role = await this.circleRole(circleId, userId);
    if (!role) throw fail(404, 'NOT_FOUND', 'We could not find that circle.');
    return role;
  }

  async requireAdmin(circleId: string, userId: string): Promise<MemberRole> {
    const role = await this.requireMember(circleId, userId);
    if (!ADMIN_ROLES.includes(role)) throw fail(403, 'FORBIDDEN', 'Only circle admins can do that.');
    return role;
  }

  isAdminRole(role: MemberRole) {
    return ADMIN_ROLES.includes(role);
  }

  /** Load an event the user is allowed to see (circle member). */
  async loadEvent(eventId: string, userId: string): Promise<{ event: SecretSantaEvent; role: MemberRole; isAdmin: boolean }> {
    const event = await this.prisma.secretSantaEvent.findUnique({ where: { id: eventId } });
    if (!event) throw fail(404, 'NOT_FOUND', 'We could not find that gift exchange.');
    const role = await this.requireMember(event.circleId, userId);
    return { event, role, isAdmin: this.isAdminRole(role) || event.createdById === userId };
  }

  async requireEventAdmin(eventId: string, userId: string) {
    const ctx = await this.loadEvent(eventId, userId);
    if (!ctx.isAdmin) throw fail(403, 'FORBIDDEN', 'Only the organiser can do that.');
    return ctx;
  }

  /** The caller's participant row for an event, or 404-style failure. */
  async myParticipant(eventId: string, userId: string) {
    const p = await this.prisma.participant.findUnique({ where: { eventId_userId: { eventId, userId } } });
    if (!p) throw fail(403, 'NOT_PARTICIPANT', 'You have not joined this gift exchange.');
    return p;
  }
}

/** Route guard: :id param is a circleId and the user must be a member. */
@Injectable()
export class CircleMemberGuard implements CanActivate {
  constructor(private access: AccessService) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    req.circleRole = await this.access.requireMember(req.params.id, req.user.id);
    return true;
  }
}

/** Route guard: :id param is a circleId and the user must be OWNER/ADMIN. */
@Injectable()
export class CircleAdminGuard implements CanActivate {
  constructor(private access: AccessService) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    req.circleRole = await this.access.requireAdmin(req.params.id, req.user.id);
    return true;
  }
}
