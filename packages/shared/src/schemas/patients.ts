import { z } from 'zod';
import { guardianRelationshipSchema } from '../enums.js';
import { localDateSchema } from './common.js';

const nameSchema = z.string().trim().min(1, 'Completá este dato.').max(80);
const phoneSchema = z
  .string()
  .trim()
  .regex(/^[+\d][\d\s()-]{6,24}$/, 'Ingresá un teléfono válido.');

/**
 * Alta rápida desde /pro (POST /pro/patients) y alta de paciente a cargo (POST /me/patients).
 *
 * Minimización de datos: no agregar diagnóstico, motivo de consulta, DNI ni obra social sin
 * pasar antes por docs/architecture.md, sección "Privacidad".
 */
export const createPatientSchema = z
  .object({
    firstName: nameSchema,
    lastName: nameSchema,
    birthDate: localDateSchema.optional(),
    phone: phoneSchema.optional(),
    email: z.email('Ingresá un correo válido.').optional(),
    guardianName: nameSchema.optional(),
    guardianPhone: phoneSchema.optional(),
    guardianRelationship: guardianRelationshipSchema.optional(),
  })
  .refine((patient) => patient.phone || patient.guardianPhone, {
    message: 'Cargá al menos un teléfono de contacto.',
    path: ['phone'],
  });
export type CreatePatientInput = z.infer<typeof createPatientSchema>;
