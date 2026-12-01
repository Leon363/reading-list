import { useEffect } from 'react';
import { Link } from 'react-router';
import { BookList } from '../components/book-list.tsx';
import { useListBooksQuery } from '../store/books-api.ts';

/** "/": the shared reading list, newest first. */
export function BookListPage() {
  const { data, isLoading, isError, refetch } = useListBooksQuery(undefined);

  useEffect(() => {
    document.title = 'Список книг';
  }, []);

  return (
    <main>
      <h1>Список книг</h1>
      <p>
        <Link to="/books/new">Добавить книгу</Link>
      </p>
      {isLoading && <p role="status">Загрузка…</p>}
      {isError && (
        <div role="alert">
          <p>Не удалось загрузить список книг.</p>
          <button type="button" onClick={() => void refetch()}>
            Повторить
          </button>
        </div>
      )}
      {!isError && data !== undefined && <BookList books={data.items} />}
    </main>
  );
}
