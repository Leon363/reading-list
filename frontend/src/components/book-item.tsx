import { useState, type CSSProperties } from 'react';
import { isBookStatus, type Book, type BookStatus } from '@reading-list/shared';
import { STATUS_OPTIONS } from '../lib/status.ts';
import { statusChangeErrorMessage } from '../lib/api-errors.ts';
import { useUpdateBookStatusMutation } from '../store/books-api.ts';

/**
 * One book in the list with its status control. The control shows the saved status as text
 * (FR-019); a new status is shown as saved only after the server confirms it (FR-014).
 * React escapes all text.
 */
/** `index` staggers the ribbon unrolling when the list appears (decoration only). */
export function BookItem({ book, index = 0 }: { book: Book; index?: number }) {
  const [updateBookStatus] = useUpdateBookStatusMutation();
  // The value being saved now, and the value the server confirmed until the list reloads.
  const [pending, setPending] = useState<BookStatus | null>(null);
  const [confirmed, setConfirmed] = useState<{ status: BookStatus; seenAt: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // A confirmed value applies only to the book data it was confirmed against; once the list
  // reloads with a newer `updatedAt`, the server data is shown again.
  const savedStatus =
    confirmed !== null && confirmed.seenAt === book.updatedAt ? confirmed.status : book.status;
  const selectId = `status-${book.id}`;
  const errorId = `status-error-${book.id}`;

  async function changeStatus(value: string) {
    if (!isBookStatus(value) || value === savedStatus || pending !== null) return;

    setPending(value);
    setError(null);
    try {
      const updated = await updateBookStatus({ id: book.id, status: value }).unwrap();
      setConfirmed({ status: updated.status, seenAt: book.updatedAt });
    } catch (failure: unknown) {
      setError(statusChangeErrorMessage(failure));
    } finally {
      setPending(null);
    }
  }

  // The ribbon shows the saved status only; the select shows the value being saved.
  return (
    <li
      className="book"
      data-status={savedStatus}
      style={{ '--i': Math.min(index, 12) } as CSSProperties}
    >
      <span className="ribbon" aria-hidden="true" />
      <span className="book-text">
        <span className="book-title">{book.title}</span>
        <span className="book-author">{book.author}</span>
      </span>
      <span className="book-controls">
        <label htmlFor={selectId} className="visually-hidden">
          Статус книги «{book.title}»
        </label>
        <select
          id={selectId}
          className="status-select"
          data-status={pending ?? savedStatus}
          value={pending ?? savedStatus}
          disabled={pending !== null}
          aria-describedby={error === null ? undefined : errorId}
          onChange={(event) => void changeStatus(event.target.value)}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {pending !== null && (
          <span role="status" className="book-note">
            Сохраняется…
          </span>
        )}
        {error !== null && (
          <span id={errorId} role="alert" className="inline-error">
            {error}
          </span>
        )}
      </span>
    </li>
  );
}
