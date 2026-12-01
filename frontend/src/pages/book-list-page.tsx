import { useEffect } from 'react';
import { Link } from 'react-router';
import { BookList } from '../components/book-list.tsx';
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
    <main>
      <h1>Список книг</h1>
      <p>
        <Link to="/books/new">Добавить книгу</Link>
      </p>
      <StatusFilter value={filter} onChange={setFilter} />
      {isFetching && data === undefined && <p role="status">Загрузка…</p>}
      {isError && (
        <div role="alert">
          <p>Не удалось загрузить список книг.</p>
          <button type="button" onClick={() => void refetch()}>
            Повторить
          </button>
        </div>
      )}
      {!isError && emptyState === 'empty-list' && (
        <p>
          Список пуст. <Link to="/books/new">Добавьте первую книгу</Link>
        </p>
      )}
      {!isError && emptyState === 'no-match' && filter !== 'all' && (
        <p>Нет книг со статусом «{STATUS_LABELS[filter]}».</p>
      )}
      {!isError && data !== undefined && data.items.length > 0 && <BookList books={data.items} />}
    </main>
  );
}
