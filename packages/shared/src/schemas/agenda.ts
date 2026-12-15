import { z } from 'zod';
import { appointmentSourceSchema, appointmentStatusSchema } from '../enums.js';
import { idSchema, instantSchema, localDateSchema } from './common.js';

export const agendaAppointmentSchema = z.object({
  id: idSchema,
  /** Nombre e inicial del apellido: "Tomás R." */
  patientName: z.string(),
  status: appointmentStatusSchema,
  source: appointmentSourceSchema,
  /** "Todos los martes". null si no es un turno fijo. */
  recurrenceLabel: z.string().nullable(),
});

const slotTimes = { start: instantSchema, end: instantSchema };

/**
 * GET /pro/agenda?date=YYYY-MM-DD
 *
 * El backend combina horarios de atención, turnos y bloqueos; el frontend solo pinta.
 */
export const dayAgendaSchema = z.object({
  date: localDateSchema,
  holidayName: z.string().nullable(),
  slots: z.array(
    z.discriminatedUnion('free', [
      z.object({ ...slotTimes, free: z.literal(true) }),
      z.object({
        ...slotTimes,
        free: z.literal(false),
        /** Un horario no libre tiene un turno o está bloqueado. */
        appointment: agendaAppointmentSchema.nullable(),
        blockReason: z.string().nullable(),
      }),
    ]),
  ),
  summary: z.object({ booked: z.number().int(), free: z.number().int() }),
});
export type DayAgenda = z.infer<typeof dayAgendaSchema>;
