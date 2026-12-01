// Public entry of @reading-list/shared: API types generated from openapi.yaml (the single source
// of truth, research R3), the reading status codes and the shared book messages.
// Browser-safe: Node-only helpers live in the separate "./spec-path" entry.
import type { components } from './api-types.ts';

type Schemas = components['schemas'];

export type Book = Schemas['Book'];
export type BookList = Schemas['BookList'];
export type BookStatus = Schemas['BookStatus'];
export type CreateBookRequest = Schemas['CreateBookRequest'];
export type UpdateBookStatusRequest = Schemas['UpdateBookStatusRequest'];
export type ErrorResponse = Schemas['ErrorResponse'];
export type ErrorDetail = Schemas['ErrorDetail'];
export type ErrorCode = ErrorResponse['code'];

/** data-model.md `Book.status`: the fixed set of reading status codes, in display order. */
export const BOOK_STATUSES = [
  'want_to_read',
  'reading',
  'read',
] as const satisfies readonly BookStatus[];

// Compile-time check: BOOK_STATUSES must list every BookStatus value from the contract.
// If a status is added to the contract and not here, this line stops type checking.
type AssertTrue<T extends true> = T;
type MissingStatuses = Exclude<BookStatus, (typeof BOOK_STATUSES)[number]>;
export type AllBookStatusesListed = AssertTrue<[MissingStatuses] extends [never] ? true : false>;

export function isBookStatus(value: unknown): value is BookStatus {
  return typeof value === 'string' && (BOOK_STATUSES as readonly string[]).includes(value);
}

export {
  AUTHOR_MAX_LENGTH,
  BOOK_MESSAGES,
  TITLE_MAX_LENGTH,
  type BookMessageKey,
} from './book-messages.ts';
