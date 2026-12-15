import { describe, expect, it } from 'vitest';
import {
  addDays,
  ageOn,
  dayBounds,
  formatLongDate,
  formatMinute,
  formatRecurrence,
  isoWeekday,
  localToUtc,
  overlaps,
  utcToLocal,
  weeklyDates,
} from '../src/index.js';

describe('localToUtc', () => {
  it('convierte la hora del centro a UTC (Buenos Aires es UTC-3)', () => {
    expect(localToUtc('2026-12-15', 14 * 60).toISOString()).toBe('2026-12-15T17:00:00.000Z');
  });

  it('cruza de día en UTC cuando corresponde', () => {
    expect(localToUtc('2026-12-31', 22 * 60).toISOString()).toBe('2027-01-01T01:00:00.000Z');
  });

  it('acepta 1440 como fin del día', () => {
    expect(localToUtc('2026-12-31', 1440).toISOString()).toBe('2027-01-01T03:00:00.000Z');
  });

  it('respeta la hora de reloj en un día con cambio de horario', () => {
    // El 14/3/2027 Nueva York adelanta una hora: las 09:00 son 13:00Z, no 14:00Z.
    const nineAm = localToUtc('2027-03-14', 9 * 60, 'America/New_York');
    expect(nineAm.toISOString()).toBe('2027-03-14T13:00:00.000Z');
  });

  it('rechaza fechas y minutos inválidos', () => {
    expect(() => localToUtc('2026-02-30', 0)).toThrow(RangeError);
    expect(() => localToUtc('2026-12-15', 1441)).toThrow(RangeError);
    expect(() => localToUtc('2026-12-15', 0, 'Marte/Base')).toThrow(RangeError);
  });
});

describe('utcToLocal', () => {
  it('usa el día del centro, no el de UTC', () => {
    // 01:30Z del miércoles es martes 22:30 en Buenos Aires.
    expect(utcToLocal(new Date('2026-12-16T01:30:00Z'))).toEqual({
      date: '2026-12-15',
      minuteOfDay: 22 * 60 + 30,
      weekday: 2,
    });
  });

  it('es la inversa de localToUtc', () => {
    expect(utcToLocal(localToUtc('2027-02-28', 555))).toEqual({
      date: '2027-02-28',
      minuteOfDay: 555,
      weekday: 7,
    });
  });
});

describe('dayBounds', () => {
  it('devuelve el día completo del centro', () => {
    const { start, end } = dayBounds('2026-12-15');
    expect(start.toISOString()).toBe('2026-12-15T03:00:00.000Z');
    expect(end.toISOString()).toBe('2026-12-16T03:00:00.000Z');
  });
});

describe('weeklyDates', () => {
  it('genera 12 martes cruzando el fin de año', () => {
    const dates = weeklyDates({ startDate: '2026-12-15', untilDate: '2027-03-02', weekday: 2 });
    expect(dates).toHaveLength(12);
    expect(dates.slice(0, 4)).toEqual(['2026-12-15', '2026-12-22', '2026-12-29', '2027-01-05']);
    expect(dates.at(-1)).toBe('2027-03-02');
    expect(dates.every((date) => isoWeekday(date) === 2)).toBe(true);
  });

  it('arranca en la primera ocurrencia del día pedido', () => {
    expect(weeklyDates({ startDate: '2026-12-16', untilDate: '2026-12-31', weekday: 2 })).toEqual([
      '2026-12-22',
      '2026-12-29',
    ]);
  });

  it('mantiene la quincena al extender la serie', () => {
    const base = { startDate: '2026-12-15', weekday: 2, intervalWeeks: 2 };
    const short = weeklyDates({ ...base, untilDate: '2027-01-12' });
    const long = weeklyDates({ ...base, untilDate: '2027-02-28' });
    expect(short).toEqual(['2026-12-15', '2026-12-29', '2027-01-12']);
    expect(long.slice(0, short.length)).toEqual(short);
  });

  it('devuelve vacío si la serie termina antes de la primera ocurrencia', () => {
    expect(weeklyDates({ startDate: '2026-12-16', untilDate: '2026-12-18', weekday: 2 })).toEqual(
      [],
    );
  });
});

describe('overlaps', () => {
  const slot = (from: string, to: string) => ({
    start: new Date(`2026-12-15T${from}:00Z`),
    end: new Date(`2026-12-15T${to}:00Z`),
  });

  it('no considera superpuestos a dos turnos consecutivos', () => {
    expect(overlaps(slot('10:00', '10:50'), slot('10:50', '11:40'))).toBe(false);
  });

  it('detecta superposición parcial y contenida', () => {
    expect(overlaps(slot('10:00', '10:50'), slot('10:30', '11:20'))).toBe(true);
    expect(overlaps(slot('10:00', '12:00'), slot('10:30', '11:00'))).toBe(true);
  });
});

describe('ageOn', () => {
  it('cumple años el día del cumpleaños, no antes', () => {
    expect(ageOn('2018-12-15', '2026-12-14')).toBe(7);
    expect(ageOn('2018-12-15', '2026-12-15')).toBe(8);
  });
});

describe('textos', () => {
  it('formatea como en los bocetos', () => {
    expect(formatLongDate('2026-12-08')).toBe('Martes 8 de diciembre');
    expect(formatMinute(9 * 60)).toBe('09:00');
    expect(formatRecurrence(2)).toBe('Todos los martes');
    expect(formatRecurrence(6)).toBe('Todos los sábados');
    expect(formatRecurrence(2, 2)).toBe('Cada 2 semanas, los martes');
  });

  it('addDays cruza febrero bisiesto', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
});
