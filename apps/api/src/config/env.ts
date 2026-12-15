import { DEFAULT_TIMEZONE } from '@cetis/shared';
import { DateTime } from 'luxon';
import { z } from 'zod';

const booleanText = z.enum(['true', 'false']).transform((value) => value === 'true');

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'Tiene que ser una URL de PostgreSQL'),
    WEB_ORIGIN: z.url().transform((url) => new URL(url).origin),
    APP_TIMEZONE: z
      .string()
      .refine((zone) => DateTime.local({ zone }).isValid, 'No es una zona horaria IANA válida')
      .default(DEFAULT_TIMEZONE),
    SWAGGER_ENABLED: booleanText.default(false),

    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_ACCESS_TTL: z
      .string()
      .regex(/^\d+[smh]$/, 'Usá un formato como 15m')
      .default('15m'),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
    COOKIE_SECURE: booleanText.default(true),

    SMTP_HOST: z.string().min(1),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    MAIL_FROM: z.string().min(1),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    if (env.JWT_ACCESS_SECRET.startsWith('solo-desarrollo')) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_ACCESS_SECRET'],
        message: 'Es el secreto de ejemplo. Generá uno con: openssl rand -base64 48',
      });
    }
    if (!env.COOKIE_SECURE) {
      ctx.addIssue({
        code: 'custom',
        path: ['COOKIE_SECURE'],
        message: 'Tiene que ser true en producción',
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

/** Corta el arranque si falta o sobra algo, listando las variables sin mostrar sus valores. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (result.success) return result.data;
  const issues = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
  throw new Error(`Variables de entorno inválidas (ver .env.example):\n${issues.join('\n')}`);
}
