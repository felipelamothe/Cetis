import { z } from 'zod';
import { roleSchema } from '../enums.js';
import { idSchema, instantSchema } from './common.js';

/** Se guarda siempre en minúsculas y sin espacios: `User.email` es único. */
const emailSchema = z.string().trim().toLowerCase().pipe(z.email('Ingresá un correo válido.'));

/**
 * Largo mínimo y nada más: exigir símbolos o mayúsculas lleva a contraseñas peores. El máximo evita
 * que alguien haga trabajar de más al servidor con un texto enorme.
 */
const passwordSchema = z
  .string()
  .min(10, 'Usá al menos 10 caracteres.')
  .max(128, 'Usá como máximo 128 caracteres.');

const nameSchema = z.string().trim().min(1, 'Completá este dato.').max(80);
const tokenSchema = z.string().min(1).max(128);

/** POST /auth/register. Solo pacientes y responsables: al resto lo invita un ADMIN. */
export const registerSchema = z.object({
  firstName: nameSchema,
  lastName: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  /** Consentimiento explícito (Ley 25.326). La casilla no viene marcada. */
  acceptTerms: z.literal(true, 'Tenés que aceptar los términos y la política de privacidad.'),
});
export type RegisterInput = z.infer<typeof registerSchema>;

/** POST /auth/login. No valida el largo: eso le diría a un atacante qué contraseñas descartar. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Ingresá tu contraseña.').max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

/** POST /auth/forgot-password */
export const forgotPasswordSchema = z.object({ email: emailSchema });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

/** POST /auth/reset-password y POST /auth/accept-invite */
export const setPasswordSchema = z.object({ token: tokenSchema, password: passwordSchema });
export type SetPasswordInput = z.infer<typeof setPasswordSchema>;

/** POST /auth/verify-email */
export const verifyEmailSchema = z.object({ token: tokenSchema });
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

/** GET /auth/me */
export const sessionUserSchema = z.object({
  id: idSchema,
  email: z.string(),
  role: roleSchema,
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  /**
   * Perfil profesional activo. Habilita `/pro` sin importar el rol: un ADMIN que también atiende usa
   * las dos áreas con la misma cuenta.
   */
  professionalId: idSchema.nullable(),
});
export type SessionUser = z.infer<typeof sessionUserSchema>;

/**
 * Respuesta de login, refresh, reset-password y accept-invite. El refresh token no está acá: viaja
 * solo en una cookie httpOnly.
 */
export const sessionSchema = z.object({
  /** Va en el header `Authorization: Bearer …`. Se guarda en memoria, nunca en localStorage. */
  accessToken: z.string(),
  accessTokenExpiresAt: instantSchema,
  user: sessionUserSchema,
});
export type Session = z.infer<typeof sessionSchema>;
