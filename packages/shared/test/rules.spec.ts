import { describe, expect, it } from 'vitest';
import {
  acceptsAge,
  chargeOnCancellation,
  defaultModality,
  isMinor,
  isRequestExpired,
  missingPatientData,
} from '../src/index.js';

describe('acceptsAge (R16)', () => {
  const on = '2027-01-05';

  it('"de 0 a 3 años" incluye hasta el día antes de cumplir 4', () => {
    const professional = { minAge: 0, maxAge: 3 };
    expect(acceptsAge(professional, '2026-12-01', on)).toBe(true);
    expect(acceptsAge(professional, '2023-01-06', on)).toBe(true);
    expect(acceptsAge(professional, '2023-01-05', on)).toBe(false);
  });

  it('"solo adultos" empieza el día que cumple 18', () => {
    const professional = { minAge: 18, maxAge: null };
    expect(acceptsAge(professional, '2009-01-05', on)).toBe(true);
    expect(acceptsAge(professional, '2009-01-06', on)).toBe(false);
    expect(isMinor('2009-01-06', on)).toBe(true);
  });

  it('sin límites acepta cualquier edad', () => {
    expect(acceptsAge({ minAge: null, maxAge: null }, '1930-01-01', on)).toBe(true);
  });
});

describe('chargeOnCancellation (R15)', () => {
  const late = {
    status: 'CONFIRMED',
    cancellationKind: 'PATIENT',
    startsAt: new Date('2027-01-05T17:00:00Z'),
    cancelledAt: new Date('2027-01-04T17:01:00Z'),
    minHours: 24,
  } as const;

  it('el paciente que cancela a 23 h 59 min debe la sesión; a 24 h justas, no', () => {
    expect(chargeOnCancellation(late)).toBe('LATE_CANCELLATION');
    const onTime = { ...late, cancelledAt: new Date('2027-01-04T17:00:00Z') };
    expect(chargeOnCancellation(onTime)).toBeNull();
  });

  it('no se debe si cancela el centro o si el turno no estaba aceptado', () => {
    expect(chargeOnCancellation({ ...late, cancellationKind: 'CENTER' })).toBeNull();
    expect(chargeOnCancellation({ ...late, status: 'PENDING' })).toBeNull();
  });
});

describe('isRequestExpired (R14)', () => {
  const request = {
    status: 'PENDING',
    source: 'WEB',
    startsAt: new Date('2027-01-05T17:00:00Z'),
  } as const;
  const limit = new Date('2027-01-04T17:00:00Z');

  it('vence cuando faltan 24 h, no antes', () => {
    expect(isRequestExpired(request, new Date(limit.getTime() - 60_000), 24)).toBe(false);
    expect(isRequestExpired(request, limit, 24)).toBe(true);
  });

  it('no vence lo aceptado ni un turno fijo pendiente por feriado', () => {
    expect(isRequestExpired({ ...request, status: 'CONFIRMED' }, limit, 24)).toBe(false);
    expect(isRequestExpired({ ...request, source: 'RECURRING' }, limit, 24)).toBe(false);
  });
});

describe('missingPatientData (R17)', () => {
  const on = '2027-01-05';
  const base = { documentNumber: '12345678', healthInsurance: 'Particular', referralReason: 'x' };

  it('sin fecha de nacimiento no puede reservar', () => {
    expect(missingPatientData(base, on)).toEqual(['birthDate']);
  });

  it('pide referente a un menor y teléfono a un adulto', () => {
    expect(missingPatientData({ ...base, birthDate: '2018-01-01' }, on)).toEqual([
      'guardianName',
      'guardianPhone',
      'guardianRelationship',
    ]);
    expect(missingPatientData({ ...base, birthDate: '1990-01-01' }, on)).toEqual(['phone']);
    expect(missingPatientData({ ...base, birthDate: '1990-01-01', phone: '1' }, on)).toEqual([]);
  });
});

describe('defaultModality', () => {
  it('la primera entrevista es virtual y la sesión, presencial', () => {
    expect(defaultModality('INTERVIEW')).toBe('VIRTUAL');
    expect(defaultModality('SESSION')).toBe('IN_PERSON');
  });
});
