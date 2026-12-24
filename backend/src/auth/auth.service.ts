import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request, Response } from 'express';
import { randomToken, sha256 } from '../common/crypto';
import { PrismaService } from '../common/prisma.service';

const ACCESS_MS = 15 * 60 * 1000;
const REFRESH_MS = 30 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  private cookieOpts(maxAge: number) {
    return { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge };
  }

  /** Sets a fresh access + refresh cookie pair for the user. */
  async issueSession(res: Response, userId: string) {
    const access = await this.jwt.signAsync({ sub: userId }, { expiresIn: '15m' });
    const raw = randomToken(32);
    await this.prisma.refreshToken.create({ data: { userId, tokenHash: sha256(raw), expiresAt: new Date(Date.now() + REFRESH_MS) } });
    res.cookie('sc_at', access, this.cookieOpts(ACCESS_MS));
    res.cookie('sc_rt', raw, this.cookieOpts(REFRESH_MS));
  }

  /** Rotates the refresh token; returns false if it is missing/expired/revoked. */
  async refresh(req: Request, res: Response): Promise<boolean> {
    const raw = req.cookies?.sc_rt as string | undefined;
    if (!raw) return false;
    const tok = await this.prisma.refreshToken.findUnique({ where: { tokenHash: sha256(raw) } });
    if (!tok || tok.revokedAt || tok.expiresAt < new Date()) return false;
    await this.prisma.refreshToken.update({ where: { id: tok.id }, data: { revokedAt: new Date() } });
    await this.issueSession(res, tok.userId);
    return true;
  }

  async logout(req: Request, res: Response) {
    const raw = req.cookies?.sc_rt as string | undefined;
    if (raw) await this.prisma.refreshToken.updateMany({ where: { tokenHash: sha256(raw), revokedAt: null }, data: { revokedAt: new Date() } });
    res.clearCookie('sc_at', { path: '/' });
    res.clearCookie('sc_rt', { path: '/' });
  }

  /** Find by googleId, else link by email, else create. */
  async upsertGoogleUser(p: { googleId: string; email: string; name: string; avatarUrl?: string }) {
    const email = p.email.toLowerCase();
    const byGoogle = await this.prisma.user.findUnique({ where: { googleId: p.googleId } });
    if (byGoogle) return byGoogle;
    const byEmail = await this.prisma.user.findUnique({ where: { email } });
    if (byEmail) return this.prisma.user.update({ where: { id: byEmail.id }, data: { googleId: p.googleId, avatarUrl: byEmail.avatarUrl ?? p.avatarUrl } });
    return this.prisma.user.create({ data: { googleId: p.googleId, email, name: p.name, avatarUrl: p.avatarUrl } });
  }

  async devUser(email: string, name: string) {
    const e = email.toLowerCase();
    return (await this.prisma.user.findUnique({ where: { email: e } })) ?? this.prisma.user.create({ data: { email: e, name } });
  }
}
