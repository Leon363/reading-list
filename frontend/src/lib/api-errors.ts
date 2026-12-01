import { BOOK_MESSAGES, type ErrorResponse } from '@reading-list/shared';
import type { BookField, FieldErrors } from './book-form.ts';

export const SAVE_FAILED_MESSAGE =
  'Не удалось сохранить книгу. Проверьте соединение и попробуйте ещё раз.';

const BOOK_FIELDS: readonly string[] = ['title', 'author', 'status'] satisfies BookField[];

export interface SaveErrors {
  fieldErrors: FieldErrors;
  generalError: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Type guard for the contract `ErrorResponse` (data crossing a boundary is checked first). */
export function isErrorResponse(value: unknown): value is ErrorResponse {
  if (!isRecord(value) || typeof value.code !== 'string' || typeof value.message !== 'string') {
    return false;
  }
  return (
    value.details === undefined ||
    (Array.isArray(value.details) &&
      value.details.every(
        (d) => isRecord(d) && typeof d.field === 'string' && typeof d.message === 'string',
      ))
  );
}

/**
 * Turns a failed save into messages for the form: field messages from a 400 `VALIDATION_ERROR`,
 * otherwise one general message (server error, network error, unexpected body).
 */
export function toFieldErrors(error: unknown): SaveErrors {
  if (isRecord(error) && error.status === 400 && isErrorResponse(error.data)) {
    const fieldErrors: FieldErrors = {};
    for (const detail of error.data.details ?? []) {
      if (BOOK_FIELDS.includes(detail.field)) {
        fieldErrors[detail.field as BookField] = detail.message;
      }
    }
    const hasFieldErrors = Object.keys(fieldErrors).length > 0;
    return { fieldErrors, generalError: hasFieldErrors ? null : error.data.message };
  }
  return { fieldErrors: {}, generalError: SAVE_FAILED_MESSAGE };
}

export const STATUS_CHANGE_FAILED_MESSAGE = 'Не удалось изменить статус. Попробуйте ещё раз.';

/**
 * The message for a failed status change (US3-4): a missing book is named as such, every other
 * failure asks the user to try again. The list then shows the last saved status (FR-014).
 */
export function statusChangeErrorMessage(error: unknown): string {
  if (isRecord(error) && error.status === 404) {
    return BOOK_MESSAGES.BOOK_NOT_FOUND;
  }
  return STATUS_CHANGE_FAILED_MESSAGE;
}
