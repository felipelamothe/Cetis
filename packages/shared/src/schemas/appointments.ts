import { z } from 'zod';
import { appointmentKindSchema, modalitySchema } from '../enums.js';
import { idSchema, instantSchema, localDateSchema } from './common.js';

/** POST /me/appointments. El turno queda en `PENDING` hasta que la profesional lo acepta (R14). */
export const bookAppointmentSchema = z.object({
  professionalId: idSchema,
  patientId: idSchema,
  /** Obligatorio solo si la profesional atiende más de una especialidad. */
  specialtyId: idSchema.optional(),
  startsAt: instantSchema,
  kind: appointmentKindSchema.default('SESSION'),
  /** Si falta, `defaultModality(kind)`. */
  modality: modalitySchema.optional(),
});
export type BookAppointmentInput = z.input<typeof bookAppointmentSchema>;

/** POST /pro/appointments */
export const scheduleAppointmentSchema = z.object({
  patientId: idSchema,
  startsAt: instantSchema,
  /** Obligatorio solo si la profesional atiende más de una especialidad. */
  specialtyId: idSchema.optional(),
  kind: appointmentKindSchema.default('SESSION'),
  /** Si falta, `defaultModality(kind)`. */
  modality: modalitySchema.optional(),
  /** Si falta, la duración habitual. La profesional puede ajustarla según el paciente. */
  durationMinutes: z.number().int().min(15).max(240).optional(),
  /** Más de una vez por semana son dos series: una por día. */
  repeat: z.enum(['NONE', 'WEEKLY', 'BIWEEKLY']).default('NONE'),
  /** Confirma que se agenda fuera del horario habitual. */
  allowOutsideHours: z.boolean().default(false),
});
export type ScheduleAppointmentInput = z.input<typeof scheduleAppointmentSchema>;

/**
 * Respuesta al crear una serie. `skipped` alimenta el mensaje
 * "Se agendaron 11 de 12 fechas. El martes 2/2 ya estaba ocupado."
 *
 * `toConfirm` son fechas creadas en `PENDING` porque caen en feriado: se hablan con el paciente.
 * `HOLIDAY` en `skipped` es para profesionales que no atienden feriados (R13).
 */
export const seriesResultSchema = z.object({
  recurringId: idSchema,
  requested: z.number().int(),
  created: z.number().int(),
  toConfirm: z.array(localDateSchema),
  skipped: z.array(z.object({ date: localDateSchema, reason: z.enum(['TAKEN', 'HOLIDAY']) })),
});
export type SeriesResult = z.infer<typeof seriesResultSchema>;

/** POST /pro/appointments/:id/attendance */
export const markAttendanceSchema = z.object({ status: z.enum(['ATTENDED', 'ABSENT']) });
export type MarkAttendanceInput = z.infer<typeof markAttendanceSchema>;

/** POST /me/appointments/:id/cancel */
export const cancelAppointmentSchema = z.object({ reason: z.string().trim().max(280).optional() });
export type CancelAppointmentInput = z.infer<typeof cancelAppointmentSchema>;

/** POST /pro/appointments/:id/cancel y /admin/appointments/:id/cancel */
export const staffCancelAppointmentSchema = cancelAppointmentSchema.extend({
  /** Quién pidió cancelar. Si fue el paciente y es tarde, la sesión se debe (R15). */
  requestedBy: z.enum(['PATIENT', 'CENTER']),
  /** Perdona el cargo de una cancelación tardía. */
  waiveCharge: z.boolean().default(false),
});
export type StaffCancelAppointmentInput = z.input<typeof staffCancelAppointmentSchema>;

/** POST /pro/appointments/:id/reject. El motivo se le muestra al paciente. */
export const rejectAppointmentSchema = cancelAppointmentSchema;
export type RejectAppointmentInput = z.infer<typeof rejectAppointmentSchema>;

/** POST …/appointments/:id/reschedule */
export const rescheduleAppointmentSchema = z.object({
  startsAt: instantSchema,
  /** `this`: solo esta vez. `following`: de acá en adelante (solo turnos fijos). */
  scope: z.enum(['this', 'following']).default('this'),
});
export type RescheduleAppointmentInput = z.input<typeof rescheduleAppointmentSchema>;

/**
 * POST /pro/recurrences/:id/end: se cancelan las instancias desde `fromDate`, inclusive.
 * El turno del día se mantiene: la app manda el día siguiente al del turno abierto.
 */
export const endSeriesSchema = z.object({ fromDate: localDateSchema });
export type EndSeriesInput = z.infer<typeof endSeriesSchema>;
