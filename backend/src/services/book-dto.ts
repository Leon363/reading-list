import type { Book } from '@reading-list/shared';
import type { BookDocument } from '../models/book.model.ts';

/**
 * Maps a stored book to the contract `Book` (data-model.md `Book._id`, `Book.createdAt`,
 * `Book.updatedAt`). Dates become ISO strings here, because the response validator checks plain
 * JSON values and a Date object would not match `format: date-time`.
 */
export function toBookDto(doc: BookDocument): Book {
  return {
    id: doc._id.toHexString(),
    title: doc.title,
    author: doc.author,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
