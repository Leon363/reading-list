import type { ErrorRequestHandler, RequestHandler } from 'express';
import { error as validatorErrors } from 'express-openapi-validator';
import { BOOK_MESSAGES, type ErrorResponse } from '@reading-list/shared';
import { AppError } from './app-error.ts';
import { mapValidatorErrors } from './validator-error-map.ts';

function isJsonParseError(err: unknown): boolean {
  return (
    err instanceof SyntaxError &&
    (err as SyntaxError & { type?: unknown }).type === 'entity.parse.failed'
  );
}

const routeNotFoundBody: ErrorResponse = {
  code: 'ROUTE_NOT_FOUND',
  message: BOOK_MESSAGES.ROUTE_NOT_FOUND,
};

/** Paths outside the contract that no route handled. */
export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json(routeNotFoundBody);
};

/**
 * Turns every error into the contract `ErrorResponse` (Principle III: one error format).
 * Unexpected errors are logged and answered without internal details.
 */
export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  if (err instanceof AppError) {
    const body: ErrorResponse = { code: err.code, message: err.message };
    if (err.details !== undefined) {
      body.details = err.details;
    }
    res.status(err.status).json(body);
    return;
  }

  if (isJsonParseError(err)) {
    res.status(400).json({ code: 'VALIDATION_ERROR', message: BOOK_MESSAGES.INVALID_JSON });
    return;
  }

  if (err instanceof validatorErrors.BadRequest) {
    res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: BOOK_MESSAGES.VALIDATION_SUMMARY,
      details: mapValidatorErrors(err.errors),
    });
    return;
  }

  if (err instanceof validatorErrors.UnsupportedMediaType) {
    res.status(400).json({ code: 'VALIDATION_ERROR', message: BOOK_MESSAGES.INVALID_JSON });
    return;
  }

  if (err instanceof validatorErrors.NotFound || err instanceof validatorErrors.MethodNotAllowed) {
    res.status(404).json(routeNotFoundBody);
    return;
  }

  console.error(err);
  res.status(500).json({ code: 'INTERNAL_ERROR', message: BOOK_MESSAGES.INTERNAL });
};
