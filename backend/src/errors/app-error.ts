import { BOOK_MESSAGES, type ErrorCode, type ErrorDetail } from '@reading-list/shared';

/** An expected error with its HTTP status and contract error code (`ErrorResponse`). */
export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details: ErrorDetail[] | undefined;

  constructor(status: number, code: ErrorCode, message: string, details?: ErrorDetail[]) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function validationError(details: ErrorDetail[]): AppError {
  return new AppError(400, 'VALIDATION_ERROR', BOOK_MESSAGES.VALIDATION_SUMMARY, details);
}

export function bookNotFound(): AppError {
  return new AppError(404, 'BOOK_NOT_FOUND', BOOK_MESSAGES.BOOK_NOT_FOUND);
}
