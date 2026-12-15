import { z } from 'zod';
import { modalitySchema } from '../enums.js';
import { idSchema, instantSchema, localDateSchema } from './common.js';

/** POST /me/appointments */
export const bookAppointmentSchema = z.object({
  professionalId: idSchema,
  patientId: idSchema,
  /** Obligatorio solo si la profesional atiende más de una especialidad. */
  specialtyId: idSchema.optional(),
  startsAt: instantSchema,
  modality: modalitySchema.default('IN_PERSON'),
});
export type BookAppointmentInput = z.input<typeof bookAppointmentSchema>;

/** POST /pro/appointments */
export const scheduleAppointmentSchema = z.object({
  patientId: idSchema,
  startsAt: instantSchema,
  /** Obligatorio solo si la profesional atiende más de una especialidad. */
  specialtyId: idSchema.optional(),
  modality: modalitySchema.default('IN_PERSON'),
  repeatWeekly: z.boolean().default(false),
  /** Confirma que se agenda fuera del horario habitual. */
  allowOutsideHours: z.boolean().default(false),
});
export type ScheduleAppointmentInput = z.input<typeof scheduleAppointmentSchema>;

/**
 * Respuesta al crear una serie. `skipped` alimenta el mensaje
 * "Se agendaron 11 de 12 fechas. El martes 2/2 ya estaba ocupado."
 */
export const seriesResultSchema = z.object({
  recurringId: idSchema,
  requested: z.number().int(),
  created: z.number().int(),
  skipped: z.array(z.object({ date: localDateSchema, reason: z.enum(['TAKEN', 'HOLIDAY']) })),
});
export type SeriesResult = z.infer<typeof seriesResultSchema>;

/** POST /pro/appointments/:id/attendance */
export const markAttendanceSchema = z.object({ status: z.enum(['ATTENDED', 'ABSENT']) });
export type MarkAttendanceInput = z.infer<typeof markAttendanceSchema>;

/** POST …/appointments/:id/cancel */
export const cancelAppointmentSchema = z.object({ reason: z.string().trim().max(280).optional() });
export type CancelAppointmentInput = z.infer<typeof cancelAppointmentSchema>;

/** POST …/appointments/:id/reschedule */
export const rescheduleAppointmentSchema = z.object({
  startsAt: instantSchema,
  /** `this`: solo esta vez. `following`: de acá en adelante (solo turnos fijos). */
  scope: z.enum(['this', 'following']).default('this'),
});
export type RescheduleAppointmentInput = z.input<typeof rescheduleAppointmentSchema>;

/** POST /pro/recurrences/:id/end: se cancelan las instancias desde `fromDate`, inclusive. */
export const endSeriesSchema = z.object({ fromDate: localDateSchema });
export type EndSeriesInput = z.infer<typeof endSeriesSchema>;
