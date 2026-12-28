import { Body, Controller, Module, Post } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  type ScheduleAppointmentInput,
  apiErrorSchema,
  scheduleAppointmentSchema,
  specialtySummarySchema,
  utcToLocal,
  addDays,
  workshopSchema,
} from '@cetis/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../src/app.module.js';
import { Public } from '../../src/common/decorators/auth.decorators.js';
import { configureApp } from '../../src/configure-app.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { type Fixtures, createFixtures, slot, truncateAll } from './support.js';

let fx: Fixtures;

/** Endpoint de prueba: crea el turno sin validar disponibilidad, para llegar a la base. */
@Public()
@Controller('test-appointments')
class TestAppointmentsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  create(@Body({ schema: scheduleAppointmentSchema }) body: ScheduleAppointmentInput) {
    const startsAt = new Date(body.startsAt);
    return this.prisma.appointment.create({
      data: {
        professionalId: fx.professionalA.id,
        specialtyId: fx.specialty.id,
        patientId: body.patientId,
        source: 'PRO_APP',
        startsAt,
        endsAt: new Date(startsAt.getTime() + 50 * 60_000),
      },
    });
  }
}

@Module({ imports: [AppModule], controllers: [TestAppointmentsController] })
class TestModule {}

let app: NestExpressApplication;
let prisma: PrismaService;

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [TestModule] }).compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);
});
afterAll(() => app.close());
beforeEach(async () => {
  await truncateAll(prisma);
  fx = await createFixtures(prisma);
});

describe('GET /health', () => {
  it('responde ok si hay base', async () => {
    await request(app.getHttpServer()).get('/api/v1/health').expect(200, { status: 'ok' });
  });
});

describe('GET /specialties', () => {
  it('cumple el contrato y cuenta solo profesionales activas', async () => {
    await prisma.professional.update({
      where: { id: fx.professionalB.id },
      data: { isActive: false },
    });
    await prisma.specialty.create({
      data: { name: 'Discontinuada', slug: 'discontinuada', isActive: false },
    });

    const { body } = await request(app.getHttpServer()).get('/api/v1/specialties').expect(200);

    const specialties = specialtySummarySchema.array().parse(body);
    expect(specialties).toEqual([
      expect.objectContaining({ slug: 'psicologia', professionalCount: 1 }),
    ]);
  });
});

describe('GET /workshops', () => {
  it('muestra solo los publicados que no terminaron, el más próximo primero', async () => {
    const today = utcToLocal(new Date()).date;
    const day = (offset: number) => new Date(`${addDays(today, offset)}T00:00:00Z`);
    const base = { description: 'Texto', isPublished: true };
    await prisma.workshop.createMany({
      data: [
        { ...base, title: 'Sin fecha' },
        { ...base, title: 'Futuro', startDate: day(10) },
        { ...base, title: 'Termina hoy', startDate: day(-5), endDate: day(0) },
        { ...base, title: 'Terminó ayer', startDate: day(-5), endDate: day(-1) },
        { ...base, title: 'Borrador', isPublished: false },
      ],
    });

    const { body } = await request(app.getHttpServer()).get('/api/v1/workshops').expect(200);

    const workshops = workshopSchema.array().parse(body);
    expect(workshops.map((w) => w.title)).toEqual(['Termina hoy', 'Futuro', 'Sin fecha']);
    expect(workshops[0]).toMatchObject({ endDate: today });
  });
});

describe('errores con formato uniforme', () => {
  it('409 SLOT_TAKEN cuando dos pedidos toman el mismo horario', async () => {
    const body = {
      patientId: fx.patientA.id,
      startsAt: slot('2027-01-05', 14).startsAt.toISOString(),
    };
    const post = () => request(app.getHttpServer()).post('/api/v1/test-appointments').send(body);

    const responses = await Promise.all([post(), post()]);

    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    const conflict = responses.find((r) => r.status === 409)!;
    expect(conflict.body).toEqual({
      statusCode: 409,
      code: 'SLOT_TAKEN',
      message: 'Ese horario acaba de ser reservado.',
      details: { resource: 'professional' },
    });
  });

  it('400 VALIDATION_ERROR con el campo que falló', async () => {
    const { body } = await request(app.getHttpServer())
      .post('/api/v1/test-appointments')
      .send({ patientId: fx.patientA.id, startsAt: '2027-01-05T14:00:00' })
      .expect(400);

    const error = apiErrorSchema.parse(body);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.details).toEqual([expect.objectContaining({ path: 'startsAt' })]);
  });

  it('404 NOT_FOUND en una ruta inexistente', async () => {
    const { body } = await request(app.getHttpServer()).get('/api/v1/nada').expect(404);
    expect(apiErrorSchema.parse(body).code).toBe('NOT_FOUND');
  });
});
