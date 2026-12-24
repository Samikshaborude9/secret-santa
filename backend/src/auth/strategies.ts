import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy as JwtStrat } from 'passport-jwt';
import { Strategy as GoogleStrat, Profile } from 'passport-google-oauth20';
import type { Request } from 'express';
import { AuthService } from './auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(JwtStrat, 'jwt') {
  constructor() {
    super({
      jwtFromRequest: (req: Request) => req?.cookies?.sc_at ?? null,
      secretOrKey: process.env.JWT_SECRET ?? 'missing-secret',
      ignoreExpiration: false,
    });
  }
  validate(payload: { sub: string }) {
    return { id: payload.sub };
  }
}

export const googleConfigured = () => !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;

/** Registered even when unconfigured (placeholder creds) — the controller returns 503 in that case. */
@Injectable()
export class GoogleStrategy extends PassportStrategy(GoogleStrat, 'google') {
  constructor(private auth: AuthService) {
    super({
      clientID: process.env.GOOGLE_CLIENT_ID || 'not-configured',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'not-configured',
      callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:4000/api/v1/auth/google/callback',
      scope: ['profile', 'email'],
    });
  }
  async validate(_at: string, _rt: string, profile: Profile) {
    const email = profile.emails?.[0]?.value;
    if (!email) throw new Error('Google account has no email');
    const user = await this.auth.upsertGoogleUser({
      googleId: profile.id,
      email,
      name: profile.displayName || email.split('@')[0],
      avatarUrl: profile.photos?.[0]?.value,
    });
    return { id: user.id };
  }
}
