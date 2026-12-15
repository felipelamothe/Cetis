import { type ErrorCode, apiErrorSchema } from '@cetis/shared';
import type { z } from 'zod';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

/** `NETWORK` es el único código que no viene de la API: no hubo respuesta. */
export type ClientErrorCode = ErrorCode | 'NETWORK';

export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    readonly code: ClientErrorCode,
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

interface RequestOptions<TSchema extends z.ZodType> {
  /** Contrato de la respuesta, de @cetis/shared. Si la API no lo cumple, falla acá. */
  schema: TSchema;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

export async function api<TSchema extends z.ZodType>(
  path: `/${string}`,
  { schema, method = 'GET', body, signal }: RequestOptions<TSchema>,
): Promise<z.output<TSchema>> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      signal,
      credentials: 'include', // cookie httpOnly del refresh token
      ...(body !== undefined && {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('NETWORK', 0, 'No pudimos conectarnos. Revisá tu conexión a internet.');
  }

  const payload: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(payload);
    if (parsed.success) {
      const { code, message, details } = parsed.data;
      throw new ApiError(code, response.status, message, details);
    }
    throw new ApiError('INTERNAL', response.status, 'Algo salió mal. Probá de nuevo en un rato.');
  }

  return schema.parse(payload);
}
