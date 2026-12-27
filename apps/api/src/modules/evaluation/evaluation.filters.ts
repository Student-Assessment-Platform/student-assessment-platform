import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { EvaluationApiErrorDto } from '@sap/types';

interface HttpRequestLike {
  url?: string;
  originalUrl?: string;
}

interface HttpResponseLike {
  status(code: number): HttpResponseLike;
  json(body: EvaluationApiErrorDto): void;
}

const STATUS_NAMES: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
};

/**
 * Global/module exception filter implementing the standard error envelope
 * from docs/API_CONTRACTS.md without leaking stack traces, SQL errors, or secrets.
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<HttpRequestLike>();
    const response = ctx.getResponse<HttpResponseLike>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'An unexpected server error occurred.';
    let details: unknown[] = [];

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const record = res as { message?: unknown; details?: unknown };
        if (typeof record.message === 'string') {
          message = record.message;
        } else if (Array.isArray(record.message)) {
          message = 'Validation failed';
          details = record.message;
        }
        if (Array.isArray(record.details)) {
          details = record.details;
        }
      }
    } else if (exception instanceof Error) {
      // Log message only (no secrets/tokens) for server-side diagnostics.
      this.logger.error(`Unhandled exception: ${exception.name}`);
    }

    const body: EvaluationApiErrorDto = {
      statusCode,
      error: STATUS_NAMES[statusCode] ?? 'Error',
      message,
      details,
      timestamp: new Date().toISOString(),
      path: request.originalUrl ?? request.url ?? '',
    };

    response.status(statusCode).json(body);
  }
}
