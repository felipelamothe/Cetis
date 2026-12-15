import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { localToUtc } from '@cetis/shared';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/configure-app.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

export async function createTestApp(): Promise<{
  app: NestExpressApplication;
  prisma: PrismaService;
}> {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}

/** Vacía todas las tablas salvo el historial de migraciones. */
export async function truncateAll(prisma: PrismaService): Promise<void> {
  const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  const names = tables.map(({ tablename }) => `"${tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE ${names} CASCADE`);
}

/** Datos mínimos para crear turnos: dos profesionales, dos pacientes, una sala. */
export async function createFixtures(prisma: PrismaService) {
  const specialty = await prisma.specialty.create({
    data: { name: 'Psicología', slug: 'psicologia' },
  });
  const room = await prisma.room.create({ data: { name: 'Sala 2' } });
  const professional = (email: string) =>
    prisma.professional.create({
      data: {
        firstName: 'Martina',
        lastName: 'Sosa',
        user: { create: { email, role: 'PROFESSIONAL' } },
        specialties: { create: { specialtyId: specialty.id } },
      },
    });
  const patient = (firstName: string) =>
    prisma.patient.create({ data: { firstName, lastName: 'García' } });

  return {
    specialty,
    room,
    professionalA: await professional('a@cetis.test'),
    professionalB: await professional('b@cetis.test'),
    patientA: await patient('Felipe'),
    patientB: await patient('Julia'),
  };
}

export type Fixtures = Awaited<ReturnType<typeof createFixtures>>;

/** Turno de 50 minutos a una hora local del centro. */
export function slot(date: string, hour: number, minute = 0) {
  const start = hour * 60 + minute;
  return { startsAt: localToUtc(date, start), endsAt: localToUtc(date, start + 50) };
}
