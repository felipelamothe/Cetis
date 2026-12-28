import { z } from 'zod';
import { modalitySchema } from '../enums.js';
import { idSchema, instantSchema } from './common.js';

/** GET /specialties */
export const specialtySummarySchema = z.object({
  id: idSchema,
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  /** Profesionales activas que atienden la especialidad. */
  professionalCount: z.number().int().min(0),
});
export type SpecialtySummary = z.infer<typeof specialtySummarySchema>;

/** GET /professionals/:id */
export const professionalProfileSchema = z.object({
  id: idSchema,
  title: z.string().nullable(),
  firstName: z.string(),
  lastName: z.string(),
  photoUrl: z.url().nullable(),
  bio: z.string().nullable(),
  infoForPatients: z.string().nullable(),
  modalities: z.array(modalitySchema),
  sessionMinutes: z.number().int().positive(),
  /** Años cumplidos, inclusive. null = sin límite de ese lado (R16). */
  minAge: z.number().int().nullable(),
  maxAge: z.number().int().nullable(),
  acceptsInsurance: z.boolean(),
  insuranceInfo: z.string().nullable(),
  specialties: z.array(
    z.object({
      id: idSchema,
      name: z.string(),
      slug: z.string(),
      interviewMinutes: z.number().int().positive(),
    }),
  ),
  defaultRoomName: z.string().nullable(),
  /** Resumen de horarios, p. ej. weekdays [1,2,3,4], 540, 1020 → "Lun–Jue", "9 a 17". */
  schedule: z
    .object({
      weekdays: z.array(z.number().int().min(1).max(7)),
      startMinute: z.number().int(),
      endMinute: z.number().int(),
    })
    .nullable(),
  nextAvailableAt: instantSchema.nullable(),
});
export type ProfessionalProfile = z.infer<typeof professionalProfileSchema>;

/**
 * GET /professionals/:id/availability
 *
 * Incluye los ocupados porque la pantalla W3 los muestra tachados. Nunca dice por qué están
 * ocupados, y omite los que quedan fuera de R2/R3 y los que la profesional no publica (R18).
 */
export const availabilitySchema = z.object({
  professionalId: idSchema,
  timezone: z.string(),
  slots: z.array(
    z.object({
      start: instantSchema,
      end: instantSchema,
      status: z.enum(['FREE', 'TAKEN']),
    }),
  ),
});
export type Availability = z.infer<typeof availabilitySchema>;
