import { HttpException } from '@nestjs/common';
import { ERROR_CODES, type ApiErrorBody, type ErrorCode } from '@cetis/shared';

/**
 * Error de negocio con el formato uniforme de la API:
 *   throw new ApiException('CANCELLATION_WINDOW_CLOSED');
 */
export class ApiException extends HttpException {
  constructor(
    readonly code: ErrorCode,
    options: { message?: string; details?: unknown } = {},
  ) {
    const { status, message } = ERROR_CODES[code];
    const body: ApiErrorBody = {
      statusCode: status,
      code,
      message: options.message ?? message,
      ...(options.details !== undefined && { details: options.details }),
    };
    super(body, status);
  }
}
