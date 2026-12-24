import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { WishKind } from '@prisma/client';
import { IsBoolean, IsEnum, IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';
import { CurrentUser } from '../common/decorators';
import { fail } from '../common/http-exception.filter';
import { PrismaService } from '../common/prisma.service';

class UpdateMeDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(60) name?: string;
  @IsOptional() @IsBoolean() remindersOn?: boolean;
}

class WishDto {
  @IsOptional() @IsEnum(WishKind) kind?: WishKind;
  @IsString() @MinLength(1) @MaxLength(200) text: string;
  @IsOptional() @IsUrl({ protocols: ['http', 'https'], require_protocol: true }) url?: string;
}
class WishPatchDto {
  @IsOptional() @IsEnum(WishKind) kind?: WishKind;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(200) text?: string;
  @IsOptional() @IsUrl({ protocols: ['http', 'https'], require_protocol: true }) url?: string;
}

const MAX_WISHES = 20;

@Controller('me')
export class UsersController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async me(@CurrentUser() id: string) {
    const u = await this.prisma.user.findUnique({ where: { id } });
    if (!u) throw fail(401, 'UNAUTHENTICATED', 'Please sign in again.');
    return { id: u.id, name: u.name, email: u.email, avatarUrl: u.avatarUrl, remindersOn: u.remindersOn };
  }

  @Patch()
  async update(@CurrentUser() id: string, @Body() dto: UpdateMeDto) {
    const u = await this.prisma.user.update({ where: { id }, data: dto });
    return { id: u.id, name: u.name, email: u.email, avatarUrl: u.avatarUrl, remindersOn: u.remindersOn };
  }

  // ---- "Dear Santa" wishlist ----
  @Get('wishlist')
  wishlist(@CurrentUser() id: string) {
    return this.prisma.wishlistItem.findMany({ where: { userId: id }, orderBy: { createdAt: 'asc' } });
  }

  @Post('wishlist')
  async addWish(@CurrentUser() id: string, @Body() dto: WishDto) {
    const count = await this.prisma.wishlistItem.count({ where: { userId: id } });
    if (count >= MAX_WISHES) throw fail(400, 'WISHLIST_FULL', `Santa can read up to ${MAX_WISHES} wishes.`);
    return this.prisma.wishlistItem.create({ data: { userId: id, kind: dto.kind ?? 'GIFT_IDEA', text: dto.text, url: dto.url } });
  }

  @Patch('wishlist/:wid')
  async editWish(@CurrentUser() id: string, @Param('wid') wid: string, @Body() dto: WishPatchDto) {
    const r = await this.prisma.wishlistItem.updateMany({ where: { id: wid, userId: id }, data: dto });
    if (!r.count) throw fail(404, 'NOT_FOUND', 'That wish was not found.');
    return this.prisma.wishlistItem.findUnique({ where: { id: wid } });
  }

  @Delete('wishlist/:wid')
  @HttpCode(200)
  async removeWish(@CurrentUser() id: string, @Param('wid') wid: string) {
    await this.prisma.wishlistItem.deleteMany({ where: { id: wid, userId: id } });
    return { ok: true };
  }
}
