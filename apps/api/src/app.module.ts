import { fileURLToPath } from 'node:url';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ApiExceptionFilter } from './common/filters/api-exception.filter.js';
import { validateEnv } from './config/env.js';
import { AppointmentsModule } from './modules/appointments/appointments.module.js';
import { AuditModule } from './modules/audit/audit.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { AvailabilityModule } from './modules/availability/availability.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { PatientsModule } from './modules/patients/patients.module.js';
import { ProfessionalsModule } from './modules/professionals/professionals.module.js';
import { RecurrencesModule } from './modules/recurrences/recurrences.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { RoomsModule } from './modules/rooms/rooms.module.js';
import { SettingsModule } from './modules/settings/settings.module.js';
import { SpecialtiesModule } from './modules/specialties/specialties.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { WorkshopsModule } from './modules/workshops/workshops.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: fileURLToPath(new URL('../../../.env', import.meta.url)),
      validate: validateEnv,
    }),
    // Límite general por IP. Login, registro y recuperación llevan uno más estricto.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    ScheduleModule.forRoot(),
    PrismaModule,

    HealthModule,
    AuthModule,
    UsersModule,
    PatientsModule,
    ProfessionalsModule,
    SpecialtiesModule,
    AvailabilityModule,
    AppointmentsModule,
    RecurrencesModule,
    RoomsModule,
    NotificationsModule,
    ReportsModule,
    AuditModule,
    SettingsModule,
    WorkshopsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
  ],
})
export class AppModule {}
