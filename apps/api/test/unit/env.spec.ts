import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import { describe, expect, it } from 'vitest';
import { validateEnv } from '../../src/config/env.js';

const example = parse(readFileSync(new URL('../../../../.env.example', import.meta.url)));

describe('validateEnv', () => {
  it('acepta .env.example tal cual en desarrollo', () => {
    const env = validateEnv(example);
    expect(env.API_PORT).toBe(4000);
    expect(env.APP_TIMEZONE).toBe('America/Argentina/Buenos_Aires');
    expect(env.COOKIE_SECURE).toBe(false);
  });

  it('rechaza los valores de ejemplo en producción', () => {
    const run = () => validateEnv({ ...example, NODE_ENV: 'production' });
    expect(run).toThrow(/JWT_ACCESS_SECRET/);
    expect(run).toThrow(/COOKIE_SECURE/);
  });

  it('nombra la variable que falta sin mostrar ningún valor', () => {
    const { DATABASE_URL: _omitted, ...rest } = example;
    expect(() => validateEnv(rest)).toThrow(/DATABASE_URL/);
    expect(() => validateEnv({ ...example, JWT_ACCESS_SECRET: 'corto' })).not.toThrow(/corto/);
  });

  it('rechaza una zona horaria inexistente', () => {
    expect(() => validateEnv({ ...example, APP_TIMEZONE: 'Argentina' })).toThrow(/APP_TIMEZONE/);
  });
});
