import { Global, Module } from '@nestjs/common';
import { AccessService, CircleAdminGuard, CircleMemberGuard } from './access.service';
import { PrismaService } from './prisma.service';
import { MailService } from '../mail/mail.service';

@Global()
@Module({
  providers: [PrismaService, AccessService, CircleMemberGuard, CircleAdminGuard, MailService],
  exports: [PrismaService, AccessService, CircleMemberGuard, CircleAdminGuard, MailService],
})
export class CommonModule {}
