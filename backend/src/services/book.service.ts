import type { Book, BookList } from '@reading-list/shared';
import { BookModel } from '../models/book.model.ts';
import { validationError } from '../errors/app-error.ts';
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

/** BR-9: newest first; books added at the same moment are ordered by id, newest first. */
export async function listBooks(): Promise<BookList> {
  const docs = await BookModel.find().sort({ createdAt: -1, _id: -1 });
  return { items: docs.map(toBookDto) };
}
