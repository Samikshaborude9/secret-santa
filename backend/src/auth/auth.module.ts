import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { GoogleStartGuard } from './google.guard';
import { GoogleStrategy, JwtStrategy } from './strategies';

@Module({
  imports: [PassportModule, JwtModule.register({ secret: process.env.JWT_SECRET ?? 'missing-secret' })],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, GoogleStrategy, GoogleStartGuard],
})
export class AuthModule {}
