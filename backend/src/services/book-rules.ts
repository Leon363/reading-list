import {
  AUTHOR_MAX_LENGTH,
  BOOK_MESSAGES,
  TITLE_MAX_LENGTH,
  isBookStatus,
  type BookStatus,
  type ErrorDetail,
} from '@reading-list/shared';

// Business rules for adding a book: data-model.md BR-1…BR-8 for `Book.title`, `Book.author` and
// `Book.status`. Pure functions: no Express and no Mongoose (constitution I).

export interface CreateBookInput {
  title?: string | undefined;
  author?: string | undefined;
  status?: string | undefined;
}

export interface ValidBook {
  title: string;
  author: string;
  status: BookStatus;
}

export type CreateBookValidation =
  { ok: true; value: ValidBook } | { ok: false; details: ErrorDetail[] };

/** BR-1: removes leading and trailing whitespace; inner spaces are kept. */
export function normalizeText(value: string): string {
  return value.trim();
}

function checkText(
  field: 'title' | 'author',
  raw: string | undefined,
  maxLength: number,
  messages: { required: string; tooLong: string },
  details: ErrorDetail[],
): string {
  const value = normalizeText(raw ?? '');
  if (value === '') {
    details.push({ field, message: messages.required });
  } else if (value.length > maxLength) {
    details.push({ field, message: messages.tooLong });
  }
  return value;
}

/** Applies BR-1…BR-8 and reports every broken rule at once (BR-6). */
export function validateCreateBookInput(input: CreateBookInput): CreateBookValidation {
  const details: ErrorDetail[] = [];

  const title = checkText(
    'title',
    input.title,
    TITLE_MAX_LENGTH,
    { required: BOOK_MESSAGES.TITLE_REQUIRED, tooLong: BOOK_MESSAGES.TITLE_TOO_LONG },
    details,
  );
  const author = checkText(
    'author',
    input.author,
    AUTHOR_MAX_LENGTH,
    { required: BOOK_MESSAGES.AUTHOR_REQUIRED, tooLong: BOOK_MESSAGES.AUTHOR_TOO_LONG },
    details,
  );

  let status: BookStatus = 'want_to_read';
  if (input.status !== undefined) {
    if (isBookStatus(input.status)) {
      status = input.status;
    } else {
      details.push({ field: 'status', message: BOOK_MESSAGES.STATUS_INVALID });
    }
  }

  return details.length > 0
    ? { ok: false, details }
    : { ok: true, value: { title, author, status } };
}
