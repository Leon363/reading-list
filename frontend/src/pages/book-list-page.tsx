import { useEffect } from 'react';
import { Link } from 'react-router';
import { BookList } from '../components/book-list.tsx';
import { ReadingOwl } from '../components/reading-owl.tsx';
import { StatusFilter } from '../components/status-filter.tsx';
import { useStatusFilter } from '../hooks/use-status-filter.ts';
import { STATUS_LABELS, emptyStateKind } from '../lib/status.ts';
import { useListBooksQuery } from '../store/books-api.ts';

/** "/": the shared reading list, newest first, filtered by the status in the address. */
export function BookListPage() {
  const [filter, setFilter] = useStatusFilter();
  // A new argument is a new request, so every filter change loads fresh data (FR-013).
  // `currentData` belongs to the current filter only, so books of the previous filter are never
  // shown under the new one while it loads.
  const {
    currentData: data,
    isFetching,
    isError,
    refetch,
  } = useListBooksQuery(filter === 'all' ? undefined : filter);

  useEffect(() => {
    document.title = filter === 'all' ? 'Список книг' : `${STATUS_LABELS[filter]} — Список книг`;
  }, [filter]);

  const emptyState = data === undefined ? null : emptyStateKind(filter, data.items.length);

  return (
    <main className="page">
      <header className="page-header">
        <div className="title-group">
          <ReadingOwl />
          <h1 className="page-title">Список книг</h1>
        </div>
        <Link to="/books/new" className="button-link">
          Добавить книгу
        </Link>
      </header>
      <StatusFilter value={filter} onChange={setFilter} />
      {isFetching && data === undefined && (
        <p role="status" className="message">
          Загрузка…
        </p>
      )}
      {isError && (
        <div role="alert" className="alert">
          <p>Не удалось загрузить список книг.</p>
          <button type="button" className="button button-quiet" onClick={() => void refetch()}>
            Повторить
          </button>
        </div>
      )}
      {!isError && emptyState === 'empty-list' && (
        <p className="message message-empty">
          <span className="ribbon" data-status="want_to_read" aria-hidden="true" />
          <span>
            Список пуст.{' '}
            <Link to="/books/new" className="text-link">
              Добавьте первую книгу
            </Link>
          </span>
        </p>
      )}
      {!isError && emptyState === 'no-match' && filter !== 'all' && (
        <p className="message">Нет книг со статусом «{STATUS_LABELS[filter]}».</p>
      )}
      {!isError && data !== undefined && data.items.length > 0 && <BookList books={data.items} />}
    </main>
  );
}
