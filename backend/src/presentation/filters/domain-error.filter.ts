import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { DomainError, DomainErrorKind } from '../../domain/errors/domain.errors';

const STATUS: Record<DomainErrorKind, number> = {
  validation: HttpStatus.BAD_REQUEST,
  not_found: HttpStatus.NOT_FOUND,
  unavailable: HttpStatus.CONFLICT,
  unauthorized: HttpStatus.UNAUTHORIZED,
};

/** Turns every error into a small JSON reply. Unexpected errors are logged and never shown to the caller. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('Error');

  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (error instanceof DomainError) {
      return res.status(STATUS[error.kind]).json({ statusCode: STATUS[error.kind], message: error.message });
    }
    if (error instanceof HttpException) {
      const body = error.getResponse();
      return res.status(error.getStatus()).json(typeof body === 'string' ? { statusCode: error.getStatus(), message: body } : body);
    }
    // The body parser's own errors (body too large, wrong encoding) carry a 4xx status.
    const status = (error as { status?: unknown } | null)?.status;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return res.status(status).json({ statusCode: status, message: status === 413 ? 'Request is too large' : 'Bad request' });
    }
    this.logger.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    return res.status(500).json({ statusCode: 500, message: 'Something went wrong' });
  }
}
