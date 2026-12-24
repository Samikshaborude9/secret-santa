import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { InviteStatus } from '@prisma/client';
import { IsBoolean, IsOptional } from 'class-validator';
import { AccessService, CircleAdminGuard } from '../common/access.service';
import { randomToken, sha256 } from '../common/crypto';
import { CurrentUser, Public } from '../common/decorators';
import { fail } from '../common/http-exception.filter';
import { PrismaService } from '../common/prisma.service';

class CreateInvitationsDto {
  @IsOptional() @IsBoolean() link?: boolean;
}

const INVITE_DAYS = 14;
const web = () => process.env.WEB_ORIGIN ?? 'http://localhost:5173';

@Controller()
export class InvitationsController {
  constructor(private prisma: PrismaService, private access: AccessService) {}

  @UseGuards(CircleAdminGuard)
  @Post('circles/:id/invitations')
  async create(@Param('id') circleId: string, @CurrentUser() userId: string, @Body() dto: CreateInvitationsDto) {
    if (!dto.link) throw fail(400, 'BAD_REQUEST', 'Ask for an invite link.');
    const expiresAt = new Date(Date.now() + INVITE_DAYS * 864e5);
    const out: { email: string | null; url: string }[] = [];

    const make = async () => {
      const token = randomToken(24);
      await this.prisma.invitation.create({ data: { circleId, tokenHash: sha256(token), expiresAt, invitedById: userId } });
      return `${web()}/join/${token}`;
    };

    if (dto.link) out.push({ email: null, url: await make() });
    return { invitations: out };
  }

  @UseGuards(CircleAdminGuard)
  @Get('circles/:id/invitations')
  list(@Param('id') circleId: string) {
    return this.prisma.invitation.findMany({
      where: { circleId, status: InviteStatus.PENDING, expiresAt: { gt: new Date() } },
      select: { id: true, expiresAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Delete('invitations/:invId')
  @HttpCode(200)
  async revoke(@Param('invId') invId: string, @CurrentUser() userId: string) {
    const inv = await this.prisma.invitation.findUnique({ where: { id: invId } });
    if (!inv) throw fail(404, 'NOT_FOUND', 'Invitation not found.');
    await this.access.requireAdmin(inv.circleId, userId);
    await this.prisma.invitation.update({ where: { id: invId }, data: { status: InviteStatus.REVOKED } });
    return { ok: true };
  }

  private async valid(token: string) {
    const inv = await this.prisma.invitation.findUnique({ where: { tokenHash: sha256(token) }, include: { circle: true } });
    if (!inv || inv.status === InviteStatus.REVOKED || inv.expiresAt < new Date())
      throw fail(404, 'INVITE_INVALID', 'This invitation has expired or was cancelled. Ask the organiser for a new one.');
    return inv;
  }

  @Public()
  @Get('invitations/:token')
  async preview(@Param('token') token: string) {
    const inv = await this.valid(token);
    const inviter = await this.prisma.user.findUnique({ where: { id: inv.invitedById }, select: { name: true } });
    return { circleName: inv.circle.name, circleType: inv.circle.type, inviterName: inviter?.name ?? 'A friend' };
  }

  @Post('invitations/:token/accept')
  @HttpCode(200)
  async accept(@Param('token') token: string, @CurrentUser() userId: string) {
    const inv = await this.valid(token);
    await this.prisma.circleMember.upsert({
      where: { circleId_userId: { circleId: inv.circleId, userId } },
      create: { circleId: inv.circleId, userId },
      update: {},
    });
    // Link invites stay valid until they expire.
    return { circleId: inv.circleId, circleName: inv.circle.name };
  }
}
