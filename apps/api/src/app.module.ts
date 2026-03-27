import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma.module';
import { AuthModule } from './auth/auth.module';
import { ProjectsModule } from './projects/projects.module';
import { VotesModule } from './votes/votes.module';
import { AuditModule } from './audit/audit.module';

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
  ],
})
export class AppModule {}
