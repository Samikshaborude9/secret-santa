import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CircleType, MemberRole } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { randomBytes } from 'crypto';
import { AccessService, CircleAdminGuard, CircleMemberGuard } from '../common/access.service';
import { CurrentUser } from '../common/decorators';
import { fail } from '../common/http-exception.filter';
import { PrismaService } from '../common/prisma.service';

class CreateCircleDto {
  @IsString() @MinLength(2) @MaxLength(60) name: string;
  @IsEnum(CircleType) type: CircleType;
  @IsOptional() @IsString() @MaxLength(300) description?: string;
  @IsOptional() @IsString() @MaxLength(300) logoUrl?: string;
}
class UpdateCircleDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(60) name?: string;
  @IsOptional() @IsString() @MaxLength(300) description?: string;
  @IsOptional() @IsString() @MaxLength(300) logoUrl?: string;
}
class RoleDto {
  @IsEnum(MemberRole) role: MemberRole;
}

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'circle';

@Controller()
export class CirclesController {
  constructor(private prisma: PrismaService, private access: AccessService) {}

  // ---------------- circles ----------------
  @Post('circles')
  async create(@CurrentUser() userId: string, @Body() dto: CreateCircleDto) {
    const circle = await this.prisma.circle.create({
      data: {
        ...dto,
        slug: `${slugify(dto.name)}-${randomBytes(3).toString('hex')}`,
        members: { create: { userId, role: MemberRole.OWNER } },
      },
    });
    return { ...circle, myRole: MemberRole.OWNER };
  }

  @Get('circles')
  async list(@CurrentUser() userId: string) {
    const rows = await this.prisma.circleMember.findMany({
      where: { userId },
      include: { circle: { include: { _count: { select: { members: true, events: true, memories: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => ({ ...r.circle, myRole: r.role }));
  }

  @UseGuards(CircleMemberGuard)
  @Get('circles/:id')
  async get(@Param('id') id: string, @CurrentUser() userId: string) {
    const circle = await this.prisma.circle.findUniqueOrThrow({
      where: { id },
      include: { _count: { select: { members: true, events: true, memories: true } } },
    });
    const myRole = await this.access.requireMember(id, userId);
    return { ...circle, myRole };
  }

  @UseGuards(CircleAdminGuard)
  @Patch('circles/:id')
  update(@Param('id') id: string, @Body() dto: UpdateCircleDto) {
    return this.prisma.circle.update({ where: { id }, data: dto });
  }

  @Delete('circles/:id')
  @HttpCode(200)
  async remove(@Param('id') id: string, @CurrentUser() userId: string) {
    const role = await this.access.requireMember(id, userId);
    if (role !== MemberRole.OWNER) throw fail(403, 'FORBIDDEN', 'Only the owner can delete a circle.');
    await this.prisma.circle.delete({ where: { id } });
    return { ok: true };
  }

  // ---------------- members ----------------
  @UseGuards(CircleMemberGuard)
  @Get('circles/:id/members')
  async members(@Param('id') id: string) {
    const members = await this.prisma.circleMember.findMany({ where: { circleId: id }, include: { user: true }, orderBy: { createdAt: 'asc' } });
    return members.map((m) => ({
      userId: m.userId,
      name: m.user.name,
      avatarUrl: m.user.avatarUrl,
      role: m.role,
    }));
  }

  @UseGuards(CircleAdminGuard)
  @Patch('circles/:id/members/:userId')
  async setRole(@Param('id') id: string, @Param('userId') target: string, @Body() dto: RoleDto) {
    if (dto.role === MemberRole.OWNER) throw fail(400, 'BAD_REQUEST', 'Ownership cannot be assigned here.');
    const m = await this.prisma.circleMember.findUnique({ where: { circleId_userId: { circleId: id, userId: target } } });
    if (!m) throw fail(404, 'NOT_FOUND', 'Member not found.');
    if (m.role === MemberRole.OWNER) throw fail(400, 'BAD_REQUEST', "The owner's role cannot be changed.");
    return this.prisma.circleMember.update({ where: { circleId_userId: { circleId: id, userId: target } }, data: { role: dto.role } });
  }

  @Delete('circles/:id/members/:userId')
  @HttpCode(200)
  async removeMember(@Param('id') id: string, @Param('userId') target: string, @CurrentUser() userId: string) {
    const role = await this.access.requireMember(id, userId);
    if (target !== userId && !this.access.isAdminRole(role)) throw fail(403, 'FORBIDDEN', 'Only admins can remove other members.');
    const m = await this.prisma.circleMember.findUnique({ where: { circleId_userId: { circleId: id, userId: target } } });
    if (!m) throw fail(404, 'NOT_FOUND', 'Member not found.');
    if (m.role === MemberRole.OWNER) throw fail(400, 'OWNER_CANNOT_LEAVE', 'The owner cannot leave. Delete the circle instead.');
    await this.prisma.circleMember.delete({ where: { circleId_userId: { circleId: id, userId: target } } });
    return { ok: true };
  }
}
