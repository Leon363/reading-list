import type { Book } from '@reading-list/shared';
import { STATUS_LABELS } from '../lib/status.ts';

/** One book in the list. The status is always shown as text (FR-019). React escapes all text. */
export function BookItem({ book }: { book: Book }) {
  return (
    <li>
      <span className="book-title">{book.title}</span>
      <span className="book-author">автор: {book.author}</span>
      <span className="book-status">
        Статус: <span>{STATUS_LABELS[book.status]}</span>
      </span>
    </li>
  );
}
