/**
 * Garantías que dependen de la base, no del servicio. Si alguno de estos tests falla, el centro
 * puede terminar con dos pacientes en el mismo horario o en la misma sala.
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import { weeklyDates } from '@cetis/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  isExclusionViolation,
  parseDatabaseError,
} from '../../src/common/errors/database-errors.js';
import type { PrismaService } from '../../src/prisma/prisma.service.js';
import { type Fixtures, createFixtures, createTestApp, slot, truncateAll } from './support.js';

let app: NestExpressApplication;
let prisma: PrismaService;
let fx: Fixtures;

beforeAll(async () => {
  ({ app, prisma } = await createTestApp());
});
afterAll(() => app.close());
beforeEach(async () => {
  await truncateAll(prisma);
  fx = await createFixtures(prisma);
});

const TUESDAY = '2027-01-05';

function booking(overrides: object = {}) {
  return {
    professionalId: fx.professionalA.id,
    patientId: fx.patientA.id,
    specialtyId: fx.specialty.id,
    source: 'WEB' as const,
    ...slot(TUESDAY, 14),
    ...overrides,
  };
}

const codeOf = (promise: Promise<unknown>) =>
  promise.then(
    () => 'ok',
    (error: unknown) => parseDatabaseError(error)?.pgCode,
  );

describe('turnos superpuestos', () => {
  it('dos reservas simultáneas del mismo horario: solo una prospera', async () => {
    const results = await Promise.allSettled([
      prisma.appointment.create({ data: booking() }),
      prisma.appointment.create({ data: booking({ patientId: fx.patientB.id }) }),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((r) => r.status === 'rejected');
    expect(isExclusionViolation(rejected?.reason)).toBe(true);
    expect(await prisma.appointment.count()).toBe(1);
  });

  it('rechaza una superposición parcial', async () => {
    await prisma.appointment.create({ data: booking() });
    const partial = booking(slot(TUESDAY, 14, 30));
    expect(await codeOf(prisma.appointment.create({ data: partial }))).toBe('23P01');
  });

  it('permite turnos consecutivos: 14:00–14:50 y 14:50–15:40', async () => {
    await prisma.appointment.create({ data: booking() });
    const next = booking(slot(TUESDAY, 14, 50));
    expect(await codeOf(prisma.appointment.create({ data: next }))).toBe('ok');
  });

  it('un turno cancelado libera el horario (R11)', async () => {
    const first = await prisma.appointment.create({ data: booking() });
    await prisma.appointment.update({ where: { id: first.id }, data: { status: 'CANCELLED' } });
    expect(await codeOf(prisma.appointment.create({ data: booking() }))).toBe('ok');
  });

  it('un turno pendiente o ausente sigue ocupando el horario', async () => {
    for (const [status, hour] of [
      ['PENDING', 9],
      ['ABSENT', 10],
    ] as const) {
      const data = booking({ ...slot(TUESDAY, hour), status });
      await prisma.appointment.create({ data });
      const again = booking(slot(TUESDAY, hour));
      expect(await codeOf(prisma.appointment.create({ data: again }))).toBe('23P01');
    }
  });
});

describe('salas', () => {
  it('dos profesionales no pueden usar la misma sala a la vez', async () => {
    const roomId = fx.room.id;
    await prisma.appointment.create({ data: booking({ roomId }) });
    const other = booking({ roomId, professionalId: fx.professionalB.id });

    const error = await prisma.appointment.create({ data: other }).catch((e: unknown) => e);
    expect(parseDatabaseError(error)).toEqual({
      pgCode: '23P01',
      constraint: 'appointment_no_overlap_room',
    });
  });

  it('las sesiones sin sala (virtuales) no chocan entre sí', async () => {
    await prisma.appointment.create({ data: booking() });
    const other = booking({ professionalId: fx.professionalB.id });
    expect(await codeOf(prisma.appointment.create({ data: other }))).toBe('ok');
  });
});

describe('rangos válidos', () => {
  it('el fin de un turno tiene que ser posterior al inicio', async () => {
    const { startsAt } = slot(TUESDAY, 14);
    const data = booking({ startsAt, endsAt: startsAt });
    expect(await codeOf(prisma.appointment.create({ data }))).toBe('23514');
  });

  it.each([
    ['día 0', { weekday: 0, startMinute: 540, endMinute: 600 }],
    ['día 8', { weekday: 8, startMinute: 540, endMinute: 600 }],
    ['fin antes del inicio', { weekday: 1, startMinute: 600, endMinute: 540 }],
    ['fin después de medianoche', { weekday: 1, startMinute: 1400, endMinute: 1441 }],
  ])('rechaza un horario de atención con %s', async (_name, rule) => {
    const data = {
      ...rule,
      professionalId: fx.professionalA.id,
      validFrom: new Date('2027-01-01T00:00:00Z'),
    };
    expect(await codeOf(prisma.availabilityRule.create({ data }))).toBe('23514');
  });
});

describe('cargos por faltar o cancelar tarde (R15)', () => {
  it.each([
    ['faltó', { status: 'ABSENT', chargeReason: 'NO_SHOW' }, 'ok'],
    [
      'canceló tarde el paciente',
      { status: 'CANCELLED', cancellationKind: 'PATIENT', chargeReason: 'LATE_CANCELLATION' },
      'ok',
    ],
    [
      'canceló el centro',
      { status: 'CANCELLED', cancellationKind: 'CENTER', chargeReason: 'LATE_CANCELLATION' },
      '23514',
    ],
    [
      'cancelado sin decir quién',
      { status: 'CANCELLED', chargeReason: 'LATE_CANCELLATION' },
      '23514',
    ],
    ['vino', { status: 'ATTENDED', chargeReason: 'NO_SHOW' }, '23514'],
  ])('%s', async (_name, data, expected) => {
    expect(await codeOf(prisma.appointment.create({ data: booking(data) }))).toBe(expected);
  });
});

describe('perfil de la profesional', () => {
  it.each([
    ['de 0 a 3 años', { minAge: 0, maxAge: 3 }, 'ok'],
    ['solo adultos', { minAge: 18, maxAge: null }, 'ok'],
    ['edades al revés', { minAge: 10, maxAge: 5 }, '23514'],
    ['paso de cero minutos', { slotStepMinutes: 0 }, '23514'],
  ])('%s', async (_name, data, expected) => {
    const update = prisma.professional.update({ where: { id: fx.professionalA.id }, data });
    expect(await codeOf(update)).toBe(expected);
  });
});

/**
 * Respalda la técnica elegida para materializar series (docs/architecture.md): un INSERT por
 * lote con ON CONFLICT DO NOTHING. Un try/catch por fecha no sirve, porque el primer error
 * aborta la transacción completa.
 */
describe('materialización de una serie', () => {
  const createSeries = () =>
    prisma.recurringAppointment.create({
      data: {
        professionalId: fx.professionalA.id,
        patientId: fx.patientA.id,
        specialtyId: fx.specialty.id,
        weekday: 2,
        startMinute: 14 * 60,
        durationMinutes: 50,
        startDate: new Date(`${TUESDAY}T00:00:00Z`),
      },
    });

  const materialize = (recurringId: string) =>
    prisma.$transaction((tx) =>
      tx.appointment.createManyAndReturn({
        data: weeklyDates({ startDate: TUESDAY, untilDate: '2027-03-23', weekday: 2 }).map((date) =>
          booking({ ...slot(date, 14), source: 'RECURRING', recurringId }),
        ),
        skipDuplicates: true,
        select: { startsAt: true },
      }),
    );

  it('agenda 11 de 12 fechas si una ya estaba ocupada', async () => {
    const taken = slot('2027-02-02', 14);
    await prisma.appointment.create({ data: booking({ ...taken, patientId: fx.patientB.id }) });

    const created = await materialize((await createSeries()).id);

    expect(created).toHaveLength(11);
    expect(created.map((a) => a.startsAt)).not.toContainEqual(taken.startsAt);
  });

  it('volver a correrla no duplica ni recrea una instancia cancelada', async () => {
    const series = await createSeries();
    expect(await materialize(series.id)).toHaveLength(12);
    await prisma.appointment.updateMany({
      where: { recurringId: series.id, startsAt: slot('2027-01-12', 14).startsAt },
      data: { status: 'CANCELLED' },
    });

    expect(await materialize(series.id)).toHaveLength(0);
    expect(await prisma.appointment.count({ where: { recurringId: series.id } })).toBe(12);
  });
});

describe('notificaciones', () => {
  it('un solo recordatorio por turno y canal, aunque el cron corra dos veces', async () => {
    const appointment = await prisma.appointment.create({ data: booking() });
    const reminder = {
      appointmentId: appointment.id,
      type: 'REMINDER',
      channel: 'EMAIL' as const,
      recipient: 'lucia@cetis.test',
    };
    const enqueue = () =>
      prisma.notificationLog.createMany({ data: [reminder], skipDuplicates: true });

    const counts = await Promise.all([enqueue(), enqueue()]);
    expect(counts.map((r) => r.count).sort()).toEqual([0, 1]);
  });
});
