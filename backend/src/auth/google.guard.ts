import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { fail } from '../common/http-exception.filter';
import { googleConfigured } from './strategies';

/** Only same-site relative paths are allowed as post-login destinations (no open redirect). */
export const safeReturnTo = (v?: unknown) => (typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') ? v : '/app');

@Injectable()
export class GoogleStartGuard extends AuthGuard('google') {
  canActivate(ctx: ExecutionContext) {
    if (!googleConfigured()) throw fail(503, 'GOOGLE_NOT_CONFIGURED', 'Google sign-in is not set up yet.');
    const http = ctx.switchToHttp();
    http.getResponse().cookie('sc_return', safeReturnTo(http.getRequest().query.returnTo), {
      httpOnly: true, sameSite: 'lax', maxAge: 10 * 60 * 1000, path: '/',
    });
    return super.canActivate(ctx);
  }
}
