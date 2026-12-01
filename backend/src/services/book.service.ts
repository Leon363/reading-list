import type { Book, BookList, BookStatus } from '@reading-list/shared';
import { BookModel } from '../models/book.model.ts';
import { bookNotFound, validationError } from '../errors/app-error.ts';
import { toBookDto } from './book-dto.ts';
import { validateCreateBookInput, type CreateBookInput } from './book-rules.ts';

// Book service: the only layer that uses BookModel (constitution VI).

/** Adds a book after applying BR-1…BR-8; throws VALIDATION_ERROR with every broken rule. */
export async function createBook(input: CreateBookInput): Promise<Book> {
  const result = validateCreateBookInput(input);
  if (!result.ok) {
    throw validationError(result.details);
  }
  const doc = await BookModel.create(result.value);
  return toBookDto(doc);
}

export interface ListBooksOptions {
  status?: BookStatus | undefined;
}

/**
 * BR-9: newest first; books added at the same moment are ordered by id, newest first.
 * BR-10: with a status, only books with that status; no match is an empty list.
 * The filter is built from the typed status value only, never from a raw request object
 * (constitution V).
 */
export async function listBooks(options: ListBooksOptions = {}): Promise<BookList> {
  const filter = options.status === undefined ? {} : { status: options.status };
  const docs = await BookModel.find(filter).sort({ createdAt: -1, _id: -1 });
  return { items: docs.map(toBookDto) };
}

/**
 * Changes only `Book.status` (data-model.md "Status transitions": any status to any other).
 * - BR-12: a book that does not exist → BOOK_NOT_FOUND.
 * - BR-15: the same status is a no-op: nothing is written and `updatedAt` stays as it was.
 * - FR-016: no version check, so the change saved last wins (research R9).
 * `createdAt` never changes, so the book keeps its place in the list (FR-012).
 */
export async function updateBookStatus(id: string, status: BookStatus): Promise<Book> {
  const current = await BookModel.findById(id);
  if (current === null) {
    throw bookNotFound();
  }
  if (current.status === status) {
    return toBookDto(current);
  }

  const updated = await BookModel.findByIdAndUpdate(
    id,
    { status },
    { new: true, runValidators: true },
  );
  if (updated === null) {
    throw bookNotFound(); // removed between the read and the update
  }
  return toBookDto(updated);
}
