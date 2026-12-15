import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { ErrorCode } from '@cetis/shared';
import type { Request, Response } from 'express';
import { Prisma } from '../../generated/prisma/client.js';
import { ApiException } from '../errors/api-exception.js';
import {
  PG_EXCLUSION_VIOLATION,
  PG_UNIQUE_VIOLATION,
  parseDatabaseError,
} from '../errors/database-errors.js';

const CODE_BY_STATUS: Record<number, ErrorCode> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'RATE_LIMITED',
};

/** Convierte cualquier error en `{ statusCode, code, message, details? }`. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('ApiException');

  catch(error: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const exception = this.toApiException(error);

    if (exception.code === 'INTERNAL') {
      const { method, path } = http.getRequest<Request>();
      this.logger.error(`${method} ${path} → ${describe(error)}`, stackOf(error));
    }
    response.status(exception.getStatus()).json(exception.getResponse());
  }

  private toApiException(error: unknown): ApiException {
    if (error instanceof ApiException) return error;

    const database = parseDatabaseError(error);
    if (database?.pgCode === PG_EXCLUSION_VIOLATION) {
      const resource = database.constraint?.endsWith('_room') ? 'room' : 'professional';
      return new ApiException('SLOT_TAKEN', { details: { resource } });
    }
    if (database?.pgCode === PG_UNIQUE_VIOLATION) return new ApiException('CONFLICT');
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return new ApiException('NOT_FOUND');
    }

    if (error instanceof HttpException) {
      return new ApiException(CODE_BY_STATUS[error.getStatus()] ?? 'INTERNAL');
    }
    return new ApiException('INTERNAL');
  }
}

/**
 * Los mensajes de Prisma y Postgres pueden incluir valores de la fila (nombres, teléfonos).
 * De esos errores solo se registra el código y la constraint.
 */
function describe(error: unknown): string {
  const database = parseDatabaseError(error);
  if (database) return `base de datos ${database.pgCode ?? '?'} (${database.constraint ?? '-'})`;
  if (!(error instanceof Error)) return 'error desconocido';
  return isPrismaError(error) ? error.constructor.name : `${error.name}: ${error.message}`;
}

function stackOf(error: unknown): string | undefined {
  return error instanceof Error && !isPrismaError(error) ? error.stack : undefined;
}

function isPrismaError(error: Error): boolean {
  return error.constructor.name.startsWith('PrismaClient');
}
