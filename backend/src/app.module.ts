import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { InstitutionsModule } from './institutions/institutions.module';
import { DepartmentsModule } from './departments/departments.module';
import { ModulesModule } from './modules/modules.module';
import { IssueTypesModule } from './issue-types/issue-types.module';
import { IssuesModule } from './issues/issues.module';
import { WorkflowModule } from './workflow/workflow.module';
import { DevelopmentModule } from './development/development.module';
import { VerificationModule } from './verification/verification.module';
import { ReportsModule } from './reports/reports.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AuditModule } from './audit/audit.module';
import { HealthModule } from './health/health.module';
import { AssignmentsModule } from './assignments/assignments.module';
import { SlaModule } from './sla/sla.module';
import { SettingsModule } from './settings/settings.module';
import { SeedModule } from './seed/seed.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 100,
    }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    InstitutionsModule,
    DepartmentsModule,
    ModulesModule,
    IssueTypesModule,
    IssuesModule,
    WorkflowModule,
    DevelopmentModule,
    VerificationModule,
    ReportsModule,
    NotificationsModule,
    AuditModule,
    HealthModule,
    AssignmentsModule,
    SlaModule,
    SettingsModule,
    SeedModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
