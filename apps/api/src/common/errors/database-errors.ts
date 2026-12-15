import { Prisma } from '../../generated/prisma/client.js';

/** Códigos de Postgres que la aplicación interpreta. */
export const PG_EXCLUSION_VIOLATION = '23P01';
export const PG_UNIQUE_VIOLATION = '23505';

export interface DatabaseErrorInfo {
  /** Código SQLSTATE de Postgres, p. ej. `23P01`. */
  pgCode: string | undefined;
  /** Nombre de la constraint, p. ej. `appointment_no_overlap_room`. */
  constraint: string | undefined;
}

/**
 * Extrae el código de Postgres de un error de Prisma. Prisma no tiene código propio para las
 * violaciones de EXCLUDE: llegan como P2039 (o P2010 en SQL crudo) con el original adentro.
 *
 * Devuelve solo código y constraint a propósito. El detalle original incluye la fila completa,
 * con datos de pacientes, y no tiene que llegar ni a los logs ni al cliente.
 */
export function parseDatabaseError(error: unknown): DatabaseErrorInfo | null {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return null;

  const adapterError = error.meta?.driverAdapterError as
    { cause?: { originalCode?: string; originalMessage?: string } } | undefined;
  const cause = adapterError?.cause;

  return {
    pgCode: cause?.originalCode,
    constraint: cause?.originalMessage?.match(/constraint "([^"]+)"/)?.[1],
  };
}

export function isExclusionViolation(error: unknown): boolean {
  return parseDatabaseError(error)?.pgCode === PG_EXCLUSION_VIOLATION;
}
