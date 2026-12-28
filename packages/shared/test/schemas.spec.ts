import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  addDays,
  bookAppointmentSchema,
  createPatientSchema,
  dayAgendaSchema,
  registerPatientSchema,
  settingsSchema,
  utcToLocal,
} from '../src/index.js';

describe('DEFAULT_SETTINGS', () => {
  it('coincide con lo que definió el centro (R2, R4, R7) y el documento técnico (R3, R8)', () => {
    expect(DEFAULT_SETTINGS['booking.minLeadMinutes']).toBe(48 * 60);
    expect(DEFAULT_SETTINGS['booking.maxUpcomingPerPatient']).toBeNull();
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

  it('no deja que una solicitud venza apenas se hace', () => {
    const result = settingsSchema.safeParse({
      ...DEFAULT_SETTINGS,
      'booking.requestExpiryHours': 48,
    });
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

describe('registerPatientSchema', () => {
  const adult = {
    firstName: 'Lucía',
    lastName: 'García',
    birthDate: '1990-05-10',
    documentNumber: '12.345.678',
    healthInsurance: 'Particular',
    referralReason: 'Consulta espontánea',
    phone: '+54 9 11 5555-0100',
  };
  const failedFields = (input: object) =>
    registerPatientSchema.safeParse(input).error?.issues.map((issue) => issue.path[0]);

  it('acepta a un adulto con sus datos y normaliza el DNI', () => {
    expect(registerPatientSchema.parse(adult).documentNumber).toBe('12345678');
  });

  it('exige lo que pidió el centro', () => {
    expect(failedFields({ firstName: 'Lucía', lastName: 'García' })).toEqual([
      'birthDate',
      'documentNumber',
      'healthInsurance',
      'referralReason',
    ]);
  });

  it('a un menor le exige adulto referente y no teléfono propio', () => {
    const { phone: _phone, ...rest } = adult;
    const minor = { ...rest, birthDate: addDays(utcToLocal(new Date()).date, -3000) };
    expect(failedFields(minor)).toEqual(['guardianName', 'guardianPhone', 'guardianRelationship']);
    const guardian = {
      guardianName: 'Ana García',
      guardianPhone: '+54 9 11 5555-0101',
      guardianRelationship: 'MOTHER',
    };
    expect(failedFields({ ...minor, ...guardian })).toBeUndefined();
  });

  it('a un adulto le exige teléfono', () => {
    expect(failedFields({ ...adult, phone: undefined })).toEqual(['phone']);
  });

  it('rechaza un nacimiento futuro y un DNI con letras', () => {
    expect(failedFields({ ...adult, birthDate: '2999-01-01' })).toContain('birthDate');
    expect(failedFields({ ...adult, documentNumber: 'AB123456' })).toEqual(['documentNumber']);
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
            kind: 'SESSION',
            modality: 'IN_PERSON',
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
      summary: { booked: 1, pending: 0, free: 1 },
    });
    expect(result.success).toBe(true);
  });
});
