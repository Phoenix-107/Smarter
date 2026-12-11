import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';

/**
 * Normalizes NestJS HttpExceptions and unexpected errors to `{ error, errors?, statusCode }`
 * to match the mobile client's expected API error contract.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        res.status(status).json({ error: body, statusCode: status });
        return;
      }
      const record = body as Record<string, unknown>;
      const rawMessage = record.message;
      const errors = Array.isArray(record.errors)
        ? (record.errors as string[])
        : Array.isArray(rawMessage)
          ? (rawMessage as string[])
          : undefined;
      const error =
        typeof record.error === 'string' && record.error !== 'Bad Request' && record.error !== 'Unauthorized'
          ? record.error
          : typeof rawMessage === 'string'
            ? rawMessage
            : errors?.[0] || exception.message;

      res.status(status).json({ error, ...(errors ? { errors } : {}), statusCode: status });
      return;
    }

    const err = exception as Error & { statusCode?: number };
    const status = err?.statusCode || HttpStatus.INTERNAL_SERVER_ERROR;
    res.status(status).json({
      error: err?.message || 'Internal server error',
      statusCode: status,
    });
  }
}
