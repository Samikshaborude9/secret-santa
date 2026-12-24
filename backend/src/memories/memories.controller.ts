import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MemoryKind } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import type { Response } from 'express';
import { existsSync, mkdirSync, openSync, readSync, closeSync } from 'fs';
import { unlink } from 'fs/promises';
import { diskStorage } from 'multer';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { AccessService, CircleMemberGuard } from '../common/access.service';
import { CurrentUser } from '../common/decorators';
import { fail } from '../common/http-exception.filter';
import { IMAGE_EXT, maxUploadBytes, safeUploadPath, uploadRoot } from '../common/paths';
import { PrismaService } from '../common/prisma.service';

/** Verify the real file bytes, not the client-claimed content type. */
function sniff(abs: string): string | null {
  const fd = openSync(abs, 'r');
  const b = Buffer.alloc(12);
  readSync(fd, b, 0, 12, 0);
  closeSync(fd);
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  if (b.subarray(0, 3).toString() === 'GIF') return 'image/gif';
  return null;
}

const storage = (sub: string) =>
  diskStorage({
    destination: (req, _file, cb) => {
      const dir = join(uploadRoot(), sub, String(req.params.id), String(new Date().getFullYear()));
      mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (_req, file, cb) => cb(null, randomUUID() + (IMAGE_EXT[file.mimetype] ?? '.bin')),
  });

const imageOnly = (_req: unknown, file: Express.Multer.File, cb: (e: Error | null, ok: boolean) => void) =>
  cb(file.mimetype in IMAGE_EXT ? null : fail(400, 'BAD_FILE_TYPE', 'Please upload a JPG, PNG, WebP or GIF image.'), file.mimetype in IMAGE_EXT);

class UploadMemoryDto {
  @IsOptional() @IsEnum(MemoryKind) kind?: MemoryKind;
  @IsOptional() @IsString() eventId?: string;
  @IsOptional() @IsString() @MaxLength(140) caption?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(20000) width?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(20000) height?: number;
}
class ListQuery {
  @IsOptional() @Type(() => Number) @IsInt() year?: number;
  @IsOptional() @IsString() eventId?: string;
  @IsOptional() @IsEnum(MemoryKind) kind?: MemoryKind;
  @IsOptional() @IsString() cursor?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(60) limit?: number;
}
class UploadCollageDto {
  @IsString() @MaxLength(80) title: string;
  @IsString() @MaxLength(40) layout: string;
  @IsOptional() @IsString() @MaxLength(100_000) stateJson?: string;
}

const fileUrl = (kind: 'memories' | 'collages', id: string) => `/api/v1/${kind}/${id}/file`;

@Controller()
export class MemoriesController {
  constructor(private prisma: PrismaService, private access: AccessService) {}

  private async validateUpload(file: Express.Multer.File | undefined) {
    if (!file) throw fail(400, 'NO_FILE', 'Please choose a photo to upload.');
    if (sniff(file.path) === null) {
      await unlink(file.path).catch(() => undefined);
      throw fail(400, 'BAD_FILE_TYPE', 'That file does not look like a real image.');
    }
  }

  // ---------------- memories ----------------
  @UseGuards(CircleMemberGuard)
  @Post('circles/:id/memories')
  @UseInterceptors(FileInterceptor('file', { storage: storage('circles'), fileFilter: imageOnly, limits: { fileSize: maxUploadBytes(), files: 1 } }))
  async upload(@Param('id') circleId: string, @CurrentUser() userId: string, @UploadedFile() file: Express.Multer.File, @Body() dto: UploadMemoryDto) {
    await this.validateUpload(file);
    const rel = join('circles', circleId, String(new Date().getFullYear()), file.filename).replace(/\\/g, '/');
    try {
      if (dto.eventId && !(await this.prisma.secretSantaEvent.findFirst({ where: { id: dto.eventId, circleId } }))) throw fail(400, 'BAD_REQUEST', 'That gift exchange is not in this circle.');
      const m = await this.prisma.memory.create({
        data: { circleId, uploaderId: userId, kind: dto.kind ?? 'PHOTO', eventId: dto.eventId, caption: dto.caption, width: dto.width, height: dto.height, filePath: rel, year: new Date().getFullYear() },
      });
      return { ...this.shape(m), canDelete: true };
    } catch (e) {
      await unlink(file.path).catch(() => undefined); // don't leave orphan files behind
      throw e;
    }
  }

  private shape(m: { id: string; kind: MemoryKind; caption: string | null; width: number | null; height: number | null; year: number; eventId: string | null; uploaderId: string; createdAt: Date }) {
    return { id: m.id, url: fileUrl('memories', m.id), kind: m.kind, caption: m.caption, width: m.width, height: m.height, year: m.year, eventId: m.eventId, uploaderId: m.uploaderId, createdAt: m.createdAt };
  }

  @UseGuards(CircleMemberGuard)
  @Get('circles/:id/memories')
  async list(@Param('id') circleId: string, @CurrentUser() userId: string, @Query() q: ListQuery) {
    const take = q.limit ?? 30;
    const role = await this.access.requireMember(circleId, userId);
    const rows = await this.prisma.memory.findMany({
      where: { circleId, year: q.year, eventId: q.eventId, kind: q.kind },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: take + 1,
      ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
      include: { uploader: { select: { name: true } } },
    });
    const items = rows.slice(0, take).map((m) => ({ ...this.shape(m), uploaderName: m.uploader.name, canDelete: m.uploaderId === userId || this.access.isAdminRole(role) }));
    const years = await this.prisma.memory.groupBy({ by: ['year'], where: { circleId }, orderBy: { year: 'desc' } });
    return { items, nextCursor: rows.length > take ? rows[take - 1].id : null, years: years.map((y) => y.year) };
  }

  private async sendFile(res: Response, circleId: string, userId: string, rel: string) {
    await this.access.requireMember(circleId, userId); // only circle members can view files
    const abs = safeUploadPath(rel);
    if (!existsSync(abs)) throw fail(404, 'NOT_FOUND', 'That photo has gone missing.');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.sendFile(abs);
  }

  @Get('memories/:mid/file')
  async file(@Param('mid') mid: string, @CurrentUser() userId: string, @Res() res: Response) {
    const m = await this.prisma.memory.findUnique({ where: { id: mid } });
    if (!m) throw fail(404, 'NOT_FOUND', 'Photo not found.');
    return this.sendFile(res, m.circleId, userId, m.filePath);
  }

  @Delete('memories/:mid')
  @HttpCode(200)
  async remove(@Param('mid') mid: string, @CurrentUser() userId: string) {
    const m = await this.prisma.memory.findUnique({ where: { id: mid } });
    if (!m) throw fail(404, 'NOT_FOUND', 'Photo not found.');
    const role = await this.access.requireMember(m.circleId, userId);
    if (m.uploaderId !== userId && !this.access.isAdminRole(role)) throw fail(403, 'FORBIDDEN', 'Only the uploader or an admin can remove this photo.');
    await this.prisma.memory.delete({ where: { id: mid } });
    await unlink(safeUploadPath(m.filePath)).catch(() => undefined);
    return { ok: true };
  }

  // ---------------- collages (the PNG is rendered in the browser, then uploaded) ----------------
  @UseGuards(CircleMemberGuard)
  @Post('circles/:id/collages')
  @UseInterceptors(FileInterceptor('file', { storage: storage('collages'), fileFilter: imageOnly, limits: { fileSize: maxUploadBytes(), files: 1 } }))
  async uploadCollage(@Param('id') circleId: string, @CurrentUser() userId: string, @UploadedFile() file: Express.Multer.File, @Body() dto: UploadCollageDto) {
    await this.validateUpload(file);
    let state: unknown = undefined;
    if (dto.stateJson) {
      try { state = JSON.parse(dto.stateJson); } catch { await unlink(file.path).catch(() => undefined); throw fail(400, 'BAD_STATE', 'The collage data was not valid.'); }
    }
    const rel = join('collages', circleId, String(new Date().getFullYear()), file.filename).replace(/\\/g, '/');
    const c = await this.prisma.collage.create({
      data: { circleId, createdById: userId, title: dto.title, layout: dto.layout, stateJson: state as any, filePath: rel, year: new Date().getFullYear() },
    });
    return { id: c.id, title: c.title, layout: c.layout, url: fileUrl('collages', c.id), year: c.year, createdAt: c.createdAt };
  }

  @UseGuards(CircleMemberGuard)
  @Get('circles/:id/collages')
  async listCollages(@Param('id') circleId: string) {
    const rows = await this.prisma.collage.findMany({ where: { circleId }, orderBy: { createdAt: 'desc' }, include: { createdBy: { select: { name: true } } } });
    return rows.map((c) => ({ id: c.id, title: c.title, layout: c.layout, url: fileUrl('collages', c.id), year: c.year, createdAt: c.createdAt, createdByName: c.createdBy.name }));
  }

  @Get('collages/:cid/file')
  async collageFile(@Param('cid') cid: string, @CurrentUser() userId: string, @Res() res: Response) {
    const c = await this.prisma.collage.findUnique({ where: { id: cid } });
    if (!c?.filePath) throw fail(404, 'NOT_FOUND', 'Collage not found.');
    return this.sendFile(res, c.circleId, userId, c.filePath);
  }

  @Delete('collages/:cid')
  @HttpCode(200)
  async removeCollage(@Param('cid') cid: string, @CurrentUser() userId: string) {
    const c = await this.prisma.collage.findUnique({ where: { id: cid } });
    if (!c) throw fail(404, 'NOT_FOUND', 'Collage not found.');
    const role = await this.access.requireMember(c.circleId, userId);
    if (c.createdById !== userId && !this.access.isAdminRole(role)) throw fail(403, 'FORBIDDEN', 'Only the creator or an admin can delete this collage.');
    await this.prisma.collage.delete({ where: { id: cid } });
    if (c.filePath) await unlink(safeUploadPath(c.filePath)).catch(() => undefined);
    return { ok: true };
  }
}
