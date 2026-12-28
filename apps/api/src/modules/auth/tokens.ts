import { createHash, randomBytes } from 'node:crypto';

/** Token opaco de 32 bytes, para la cookie de sesión y los enlaces por correo. */
export const createToken = () => randomBytes(32).toString('base64url');

/**
 * Lo único que se guarda en la base. Alcanza con SHA-256, sin sal ni argon2: el token ya es
 * aleatorio y no se puede adivinar por diccionario.
 */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
