import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import type { Request, Response } from 'express';
import { Public } from '../common/decorators';
import { fail } from '../common/http-exception.filter';
import { AuthService } from './auth.service';
import { GoogleStartGuard, safeReturnTo } from './google.guard';
import { googleConfigured } from './strategies';

class DevLoginDto {
  @IsEmail() email: string;
  @IsString() @MinLength(1) @MaxLength(60) name: string;
}

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Public()
  @Get('config')
  config() {
    return { google: googleConfigured(), devLogin: process.env.DEV_LOGIN === 'true' && process.env.NODE_ENV !== 'production' };
  }

  /** Passport redirects to Google; the handler body never runs. */
  @Public()
  @UseGuards(GoogleStartGuard)
  @Get('google')
  googleStart() {}

  @Public()
  @UseGuards(AuthGuard('google'))
  @Get('google/callback')
  async googleCallback(@Req() req: Request & { user: { id: string } }, @Res() res: Response) {
    await this.auth.issueSession(res, req.user.id);
    const to = safeReturnTo(req.cookies?.sc_return);
    res.clearCookie('sc_return', { path: '/' });
    res.redirect(`${process.env.WEB_ORIGIN ?? 'http://localhost:5173'}${to}`);
  }

  /** Development convenience only. Disabled in production and unless DEV_LOGIN=true. */
  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('dev-login')
  @HttpCode(200)
  async devLogin(@Body() dto: DevLoginDto, @Res({ passthrough: true }) res: Response) {
    if (process.env.DEV_LOGIN !== 'true' || process.env.NODE_ENV === 'production') throw fail(404, 'NOT_FOUND', 'Not found.');
    const user = await this.auth.devUser(dto.email, dto.name);
    await this.auth.issueSession(res, user.id);
    return { id: user.id, name: user.name, email: user.email };
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const ok = await this.auth.refresh(req, res);
    if (!ok) throw fail(401, 'UNAUTHENTICATED', 'Your session has expired. Please sign in again.');
    return { ok: true };
  }

  @Public()
  @Post('logout')
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req, res);
    return { ok: true };
  }
}
