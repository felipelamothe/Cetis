import { hash, verify } from 'argon2';
import { createToken } from './tokens.js';

/** argon2id con los parámetros por defecto de la librería. */
export const hashPassword = (password: string) => hash(password);

let decoy: Promise<string> | undefined;

/**
 * Sin cuenta, o sin contraseña todavía, compara igual contra un hash cualquiera: si respondiera
 * antes, el tiempo revelaría qué correos tienen cuenta.
 */
export async function verifyPassword(
  passwordHash: string | null | undefined,
  password: string,
): Promise<boolean> {
  decoy ??= hash(createToken());
  const matches = await verify(passwordHash ?? (await decoy), password);
  return matches && Boolean(passwordHash);
}
