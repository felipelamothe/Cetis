import { z } from 'zod';
import { guardianRelationshipSchema } from '../enums.js';
import { isMinor } from '../rules.js';
import { utcToLocal } from '../time.js';
import { localDateSchema } from './common.js';

const REQUIRED = 'Completá este dato.';
const nameSchema = z.string().trim().min(1, REQUIRED).max(80);
const phoneSchema = z
  .string()
  .trim()
  .regex(/^[+\d][\d\s()-]{6,24}$/, 'Ingresá un teléfono válido.');

const today = () => utcToLocal(new Date()).date;
const birthDateSchema = localDateSchema.refine(
  (date) => date <= today(),
  'La fecha de nacimiento no puede ser futura.',
);

/** Acepta "12.345.678" y guarda "12345678". */
const documentNumberSchema = z
  .string()
  .overwrite((value) => value.replace(/[.\s]/g, ''))
  .regex(/^\d{7,8}$/, 'Ingresá el DNI, solo números.');

const healthInsuranceSchema = z.string().trim().min(1, REQUIRED).max(80);

/** Dato de salud: ver docs/architecture.md, sección 13, antes de mostrarlo en otra pantalla. */
const referralReasonSchema = z.string().trim().min(1, REQUIRED).max(500);

/**
 * Alta rápida desde /pro y /admin (POST /pro/patients): alcanza con nombre y un teléfono.
 *
 * Minimización de datos: no agregar campos sin pasar antes por docs/architecture.md, sección 13.
 */
export const createPatientSchema = z
  .object({
    firstName: nameSchema,
    lastName: nameSchema,
    birthDate: birthDateSchema.optional(),
    documentNumber: documentNumberSchema.optional(),
    healthInsurance: healthInsuranceSchema.optional(),
    referralReason: referralReasonSchema.optional(),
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

/**
 * Alta de un paciente desde la web (POST /me/patients), con todo lo que el centro pide para reservar
 * (R17). Si es menor exige un adulto referente; si es mayor, su propio teléfono.
 */
export const registerPatientSchema = z
  .object({
    firstName: nameSchema,
    lastName: nameSchema,
    birthDate: birthDateSchema,
    documentNumber: documentNumberSchema,
    /** "Particular" si no tiene. */
    healthInsurance: healthInsuranceSchema,
    referralReason: referralReasonSchema,
    phone: phoneSchema.optional(),
    guardianName: nameSchema.optional(),
    guardianPhone: phoneSchema.optional(),
    guardianRelationship: guardianRelationshipSchema.optional(),
  })
  .superRefine((patient, ctx) => {
    const required = isMinor(patient.birthDate, today())
      ? (['guardianName', 'guardianPhone', 'guardianRelationship'] as const)
      : (['phone'] as const);
    for (const field of required) {
      if (!patient[field]) ctx.addIssue({ code: 'custom', path: [field], message: REQUIRED });
    }
  });
export type RegisterPatientInput = z.infer<typeof registerPatientSchema>;
