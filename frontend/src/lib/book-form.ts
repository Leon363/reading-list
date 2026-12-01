import {
  AUTHOR_MAX_LENGTH,
  BOOK_MESSAGES,
  TITLE_MAX_LENGTH,
  type BookStatus,
  type CreateBookRequest,
} from '@reading-list/shared';

// Client-side copy of the add-book rules (data-model.md BR-1…BR-7 for `Book.title`,
// `Book.author`, `Book.status`) for instant feedback. The backend stays the authority (research R4).

export type BookField = 'title' | 'author' | 'status';
export type FieldErrors = Partial<Record<BookField, string>>;

export interface BookDraft {
  title: string;
  author: string;
  /** '' means "not chosen"; it is sent as the default status (BR-7). */
  status: BookStatus | '';
}

/** BR-1: removes outer whitespace and keeps inner spaces. */
export function normalizeText(value: string): string {
  return value.trim();
}

function checkText(value: string, maxLength: number, required: string, tooLong: string) {
  const text = normalizeText(value);
  if (text === '') return required;
  if (text.length > maxLength) return tooLong;
  return undefined;
}

/** Returns the message for each invalid field; an empty object means the draft can be sent. */
export function validateBookDraft(draft: BookDraft): FieldErrors {
  const errors: FieldErrors = {};
  const title = checkText(
    draft.title,
    TITLE_MAX_LENGTH,
    BOOK_MESSAGES.TITLE_REQUIRED,
    BOOK_MESSAGES.TITLE_TOO_LONG,
  );
  const author = checkText(
    draft.author,
    AUTHOR_MAX_LENGTH,
    BOOK_MESSAGES.AUTHOR_REQUIRED,
    BOOK_MESSAGES.AUTHOR_TOO_LONG,
  );
  if (title !== undefined) errors.title = title;
  if (author !== undefined) errors.author = author;
  return errors;
}

export function toCreateBookRequest(draft: BookDraft): CreateBookRequest {
  return {
    title: normalizeText(draft.title),
    author: normalizeText(draft.author),
    status: draft.status === '' ? 'want_to_read' : draft.status,
  };
}
