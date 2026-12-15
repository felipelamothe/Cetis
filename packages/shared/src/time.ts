/**
 * Fechas y zona horaria. Todo cálculo de "qué día es" o "a qué hora" pasa por acá.
 *
 * Tres representaciones, que no se mezclan:
 *  - Instante:      `Date` en UTC. Lo que se guarda en la base (timestamptz).
 *  - Fecha local:   texto `YYYY-MM-DD`, un día del calendario del centro.
 *  - Minuto local:  entero 0–1440 desde medianoche, hora de reloj del centro.
 */
import { DateTime } from 'luxon';

export const DEFAULT_TIMEZONE = 'America/Argentina/Buenos_Aires';

const MINUTES_PER_DAY = 1440;

/** Fecha local del centro, `YYYY-MM-DD`. */
export type LocalDate = string;

export interface Interval {
  start: Date;
  end: Date;
}

function localDay(date: LocalDate, timezone: string): DateTime<true> {
  const day = DateTime.fromFormat(date, 'yyyy-MM-dd', { zone: timezone });
  if (!day.isValid) throw new RangeError(`Fecha local inválida: "${date}" (${timezone})`);
  return day;
}

/**
 * Convierte "el 2026-12-15 a los 840 minutos (14:00)" en un instante UTC.
 *
 * Fija la hora de reloj en lugar de sumar minutos a la medianoche: en un día con cambio de
 * horario, sumar 540 minutos no da las 09:00.
 */
export function localToUtc(
  date: LocalDate,
  minuteOfDay: number,
  timezone: string = DEFAULT_TIMEZONE,
): Date {
  if (!Number.isInteger(minuteOfDay) || minuteOfDay < 0 || minuteOfDay > MINUTES_PER_DAY) {
    throw new RangeError(`Minuto del día inválido: ${minuteOfDay}`);
  }
  const day = localDay(date, timezone);
  if (minuteOfDay === MINUTES_PER_DAY) return day.plus({ days: 1 }).startOf('day').toJSDate();
  return day.set({ hour: Math.floor(minuteOfDay / 60), minute: minuteOfDay % 60 }).toJSDate();
}

/** Fecha, minuto y día de la semana (ISO: 1 = lunes … 7 = domingo) de un instante. */
export function utcToLocal(
  instant: Date,
  timezone: string = DEFAULT_TIMEZONE,
): { date: LocalDate; minuteOfDay: number; weekday: number } {
  const local = DateTime.fromJSDate(instant, { zone: timezone });
  if (!local.isValid) throw new RangeError('Instante o zona horaria inválidos');
  return {
    date: local.toFormat('yyyy-MM-dd'),
    minuteOfDay: local.hour * 60 + local.minute,
    weekday: local.weekday,
  };
}

/** Día de la semana ISO (1 = lunes … 7 = domingo) de una fecha local. */
export function isoWeekday(date: LocalDate): number {
  return localDay(date, 'utc').weekday;
}

export function addDays(date: LocalDate, days: number): LocalDate {
  return localDay(date, 'utc').plus({ days }).toFormat('yyyy-MM-dd');
}

/** Límites UTC de un día del centro: [00:00, 00:00 del día siguiente). */
export function dayBounds(date: LocalDate, timezone: string = DEFAULT_TIMEZONE): Interval {
  return { start: localToUtc(date, 0, timezone), end: localToUtc(date, MINUTES_PER_DAY, timezone) };
}

/**
 * Fechas de una serie semanal o quincenal, con ambos extremos incluidos.
 * El ciclo se cuenta desde la primera ocurrencia a partir de `startDate`, así que extender la
 * serie más adelante nunca cambia qué semanas tocan.
 */
export function weeklyDates(params: {
  startDate: LocalDate;
  untilDate: LocalDate;
  weekday: number;
  intervalWeeks?: number;
}): LocalDate[] {
  const { startDate, untilDate, weekday, intervalWeeks = 1 } = params;
  if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) {
    throw new RangeError(`Día de la semana inválido: ${weekday}`);
  }
  if (!Number.isInteger(intervalWeeks) || intervalWeeks < 1) {
    throw new RangeError(`Intervalo de semanas inválido: ${intervalWeeks}`);
  }

  const dates: LocalDate[] = [];
  let current = addDays(startDate, (weekday - isoWeekday(startDate) + 7) % 7);
  while (current <= untilDate) {
    dates.push(current);
    current = addDays(current, 7 * intervalWeeks);
  }
  return dates;
}

/** Superposición de intervalos [inicio, fin): dos turnos consecutivos no se pisan. */
export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}

/** Edad cumplida a una fecha. `birthDate` es una fecha local `YYYY-MM-DD`. */
export function ageOn(birthDate: LocalDate, on: LocalDate): number {
  return Math.floor(localDay(on, 'utc').diff(localDay(birthDate, 'utc'), 'years').years);
}

// ───────── Textos de interfaz ─────────

const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
// Sábado y domingo llevan "s" en plural; los demás no cambian.
const WEEKDAYS_PLURAL = [
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábados',
  'domingos',
];
const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/** "Martes 15 de diciembre" */
export function formatLongDate(date: LocalDate): string {
  const day = localDay(date, 'utc');
  const weekday = WEEKDAYS[day.weekday - 1]!;
  return `${weekday[0]!.toUpperCase()}${weekday.slice(1)} ${day.day} de ${MONTHS[day.month - 1]}`;
}

/** 840 → "14:00" */
export function formatMinute(minuteOfDay: number): string {
  const hours = String(Math.floor(minuteOfDay / 60)).padStart(2, '0');
  return `${hours}:${String(minuteOfDay % 60).padStart(2, '0')}`;
}

/** "Todos los martes", "Todos los sábados", "Cada 2 semanas, los martes" */
export function formatRecurrence(weekday: number, intervalWeeks = 1): string {
  const day = WEEKDAYS_PLURAL[weekday - 1];
  if (!day) throw new RangeError(`Día de la semana inválido: ${weekday}`);
  return intervalWeeks === 1 ? `Todos los ${day}` : `Cada ${intervalWeeks} semanas, los ${day}`;
}
