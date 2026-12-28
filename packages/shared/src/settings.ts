import { z } from 'zod';

/**
 * Políticas del centro guardadas en la tabla Setting (una fila por clave).
 * Los valores por defecto son los que definió el centro (docs/backlog.md, "Decisiones cerradas").
 * Lo que cambia según la profesional (feriados, edades, duración) está en Professional.
 *
 * La zona horaria (R1) no está acá a propósito: se fija con APP_TIMEZONE al instalar.
 */
const settingsShape = z.object({
  /** R2: anticipación mínima para reservar online: 48 horas. */
  'booking.minLeadMinutes': z.number().int().min(0).default(2880),
  /**
   * R14: una reserva web que la profesional no respondió se cancela sola cuando faltan estas horas
   * para el turno.
   */
  'booking.requestExpiryHours': z.number().int().min(0).default(24),
  /** R3: horizonte máximo de reserva online. */
  'booking.maxHorizonDays': z.number().int().min(1).max(365).default(60),
  /** R7: turnos futuros por paciente vía web. null = sin límite. */
  'booking.maxUpcomingPerPatient': z.number().int().min(1).nullable().default(null),
  /**
   * Cada cuántos minutos empieza un horario, si la profesional no definió otro en
   * `Professional.slotStepMinutes`. Con 60, las sesiones empiezan en punto.
   */
  'booking.slotStepMinutes': z.number().int().min(5).max(240).default(60),
  /** R4: hasta cuántas horas antes cancela el paciente sin abonar la sesión. */
  'cancellation.minHours': z.number().int().min(0).default(24),
  /** R8: semanas de turnos fijos que se generan por adelantado. */
  'recurrence.horizonWeeks': z.number().int().min(1).max(52).default(12),
  /** Recordatorio 24 h antes también para cada sesión de un turno fijo. */
  'notifications.remindRecurring': z.boolean().default(true),
});

/**
 * Los turnos fijos se generan con más anticipación de la que permite la web. Si no, un paciente
 * podría reservar online un horario fijo que todavía no existe como turno en la base.
 */
export const settingsSchema = settingsShape
  .refine((s) => s['recurrence.horizonWeeks'] * 7 > s['booking.maxHorizonDays'], {
    message: 'Los turnos fijos tienen que generarse más allá del horizonte de reserva online.',
    path: ['recurrence.horizonWeeks'],
  })
  // Si no, una reserva hecha sobre el límite nacería vencida.
  .refine((s) => s['booking.requestExpiryHours'] * 60 < s['booking.minLeadMinutes'], {
    message: 'La profesional necesita tiempo para responder antes de que venza la solicitud.',
    path: ['booking.requestExpiryHours'],
  });

export type Settings = z.infer<typeof settingsSchema>;
export type SettingKey = keyof Settings;

export const DEFAULT_SETTINGS: Settings = settingsSchema.parse({});
