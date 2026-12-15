import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  bookAppointmentSchema,
  createPatientSchema,
  dayAgendaSchema,
  settingsSchema,
} from '../src/index.js';

describe('DEFAULT_SETTINGS', () => {
  it('coincide con las reglas R2, R3, R4 y R8 del documento técnico', () => {
    expect(DEFAULT_SETTINGS['booking.minLeadMinutes']).toBe(120);
    expect(DEFAULT_SETTINGS['booking.maxHorizonDays']).toBe(60);
    expect(DEFAULT_SETTINGS['cancellation.minHours']).toBe(24);
    expect(DEFAULT_SETTINGS['recurrence.horizonWeeks']).toBe(12);
  });
});

describe('settingsSchema', () => {
  it('no deja que la web reserve más allá de los turnos fijos ya generados', () => {
    const result = settingsSchema.safeParse({ ...DEFAULT_SETTINGS, 'booking.maxHorizonDays': 90 });
    expect(result.success).toBe(false);
  });
});

describe('bookAppointmentSchema', () => {
  const input = { professionalId: 'p', patientId: 'x' };

  it('acepta UTC y offset', () => {
    for (const startsAt of ['2026-12-15T17:00:00Z', '2026-12-15T14:00:00-03:00']) {
      expect(bookAppointmentSchema.safeParse({ ...input, startsAt }).success).toBe(true);
    }
  });

  it('rechaza una fecha sin zona horaria', () => {
    const result = bookAppointmentSchema.safeParse({ ...input, startsAt: '2026-12-15T14:00:00' });
    expect(result.success).toBe(false);
  });
});

describe('createPatientSchema', () => {
  const name = { firstName: 'Felipe', lastName: 'García' };

  it('alcanza con el teléfono del responsable', () => {
    const result = createPatientSchema.safeParse({ ...name, guardianPhone: '+54 9 11 5555-0100' });
    expect(result.success).toBe(true);
  });

  it('exige algún teléfono', () => {
    expect(createPatientSchema.safeParse(name).success).toBe(false);
  });
});

describe('dayAgendaSchema', () => {
  it('valida una agenda con un turno fijo, un bloqueo y un horario libre', () => {
    const result = dayAgendaSchema.safeParse({
      date: '2026-12-15',
      holidayName: null,
      slots: [
        {
          start: '2026-12-15T12:00:00Z',
          end: '2026-12-15T12:50:00Z',
          free: false,
          appointment: {
            id: 'ap_1',
            patientName: 'Tomás R.',
            status: 'CONFIRMED',
            source: 'RECURRING',
            recurrenceLabel: 'Todos los martes',
          },
          blockReason: null,
        },
        {
          start: '2026-12-15T13:00:00Z',
          end: '2026-12-15T13:50:00Z',
          free: false,
          appointment: null,
          blockReason: 'Reunión de equipo',
        },
        { start: '2026-12-15T14:00:00Z', end: '2026-12-15T14:50:00Z', free: true },
      ],
      summary: { booked: 1, free: 1 },
    });
    expect(result.success).toBe(true);
  });
});
