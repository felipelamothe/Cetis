import { z } from 'zod';

/**
 * Políticas del centro guardadas en la tabla Setting (una fila por clave).
 * Los valores por defecto son los de las reglas R2 a R8 y R13.
 *
 * La zona horaria (R1) no está acá a propósito: se fija con APP_TIMEZONE al instalar.
 */
const settingsShape = z.object({
  /** R2: anticipación mínima para reservar online. */
  'booking.minLeadMinutes': z.number().int().min(0).default(120),
  /** R3: horizonte máximo de reserva online. */
  'booking.maxHorizonDays': z.number().int().min(1).max(365).default(60),
  /** R7: turnos futuros por paciente vía web. null = sin límite. A definir con el centro. */
  'booking.maxUpcomingPerPatient': z.number().int().min(1).nullable().default(4),
  /**
   * Cada cuántos minutos empieza un horario. Los bocetos muestran sesiones de 50 minutos que
   * empiezan en punto (09:00, 10:00, 11:00): 50 de sesión y 10 de descanso.
   */
  'booking.slotStepMinutes': z.number().int().min(5).max(240).default(60),
  /** R4: hasta cuántas horas antes cancela el paciente sin restricción. */
  'cancellation.minHours': z.number().int().min(0).default(24),
  /** R8: semanas de turnos fijos que se generan por adelantado. */
  'recurrence.horizonWeeks': z.number().int().min(1).max(52).default(12),
  /** Los turnos fijos no se generan en feriados. */
  'recurrence.skipHolidays': z.boolean().default(true),
  /** R13: ofrecer horarios online en feriados. */
  'holidays.onlineBooking': z.boolean().default(false),
  /** Recordatorio 24 h antes también para cada sesión de un turno fijo. */
  'notifications.remindRecurring': z.boolean().default(true),
});

/**
 * Los turnos fijos se generan con más anticipación de la que permite la web. Si no, un paciente
 * podría reservar online un horario fijo que todavía no existe como turno en la base.
 */
export const settingsSchema = settingsShape.refine(
  (s) => s['recurrence.horizonWeeks'] * 7 > s['booking.maxHorizonDays'],
  {
    message: 'Los turnos fijos tienen que generarse más allá del horizonte de reserva online.',
    path: ['recurrence.horizonWeeks'],
  },
);

export type Settings = z.infer<typeof settingsSchema>;
export type SettingKey = keyof Settings;

export const DEFAULT_SETTINGS: Settings = settingsSchema.parse({});
