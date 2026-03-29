import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma.module';
import { AuthModule } from './auth/auth.module';
import { ProjectsModule } from './projects/projects.module';
import { VotesModule } from './votes/votes.module';
import { AuditModule } from './audit/audit.module';
import { DeliverablesModule } from './deliverables/deliverables.module';
import { RisksModule } from './risks/risks.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SessionsModule } from './sessions/sessions.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    // Config globale (.env)
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    // Prisma global
    PrismaModule,
    // Modules métier
    AuthModule,
    ProjectsModule,
    VotesModule,
    AuditModule,
    NotificationsModule,
    DeliverablesModule,
    RisksModule,
    SessionsModule,
    AdminModule,
  ],
})
export class AppModule {}
