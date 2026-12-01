import { BOOK_MESSAGES, type ErrorDetail } from '@reading-list/shared';

/** One error item as express-openapi-validator reports it. */
export interface ValidatorErrorItem {
  path: string;
  message: string;
  errorCode?: string | undefined;
}

type FieldMessages = Partial<Record<string, string>>;

// BR-14: the same Russian messages as the business rules (BR-2…BR-8), chosen by field and by the
// JSON Schema keyword that failed.
const MESSAGES_BY_FIELD: Record<string, FieldMessages> = {
  title: {
    required: BOOK_MESSAGES.TITLE_REQUIRED,
    pattern: BOOK_MESSAGES.TITLE_REQUIRED,
    minLength: BOOK_MESSAGES.TITLE_REQUIRED,
    type: BOOK_MESSAGES.TITLE_NOT_TEXT,
    maxLength: BOOK_MESSAGES.TITLE_TOO_LONG,
  },
  author: {
    required: BOOK_MESSAGES.AUTHOR_REQUIRED,
    pattern: BOOK_MESSAGES.AUTHOR_REQUIRED,
    minLength: BOOK_MESSAGES.AUTHOR_REQUIRED,
    type: BOOK_MESSAGES.AUTHOR_NOT_TEXT,
    maxLength: BOOK_MESSAGES.AUTHOR_TOO_LONG,
  },
  status: {
    required: BOOK_MESSAGES.STATUS_INVALID,
    enum: BOOK_MESSAGES.STATUS_INVALID,
    type: BOOK_MESSAGES.STATUS_INVALID,
  },
  id: {
    pattern: BOOK_MESSAGES.INVALID_ID,
    type: BOOK_MESSAGES.INVALID_ID,
  },
};

function keywordOf(errorCode: string | undefined): string {
  return errorCode?.split('.')[0] ?? '';
}

function fieldOf(path: string): string {
  const segments = path.split('/').filter((segment) => segment !== '');
  return segments.at(-1) ?? 'body';
}

function messageFor(field: string, keyword: string, fallback: string): string {
  if (keyword === 'additionalProperties') {
    return BOOK_MESSAGES.UNKNOWN_FIELD;
  }
  return MESSAGES_BY_FIELD[field]?.[keyword] ?? fallback;
}

/**
 * Turns contract validation errors into per-field details (BR-14). The first error reported for a
 * field wins, so every field has one detail.
 */
export function mapValidatorErrors(errors: readonly ValidatorErrorItem[]): ErrorDetail[] {
  const details: ErrorDetail[] = [];
  const seen = new Set<string>();

  for (const error of errors) {
    const field = fieldOf(error.path);
    if (seen.has(field)) {
      continue;
    }
    seen.add(field);
    details.push({ field, message: messageFor(field, keywordOf(error.errorCode), error.message) });
  }

  return details;
}
