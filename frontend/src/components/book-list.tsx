import type { Book } from '@reading-list/shared';
import { BookItem } from './book-item.tsx';

export function BookList({ books }: { books: readonly Book[] }) {
  return (
    <ul aria-label="Список книг" className="book-list">
      {books.map((book, index) => (
        <BookItem key={book.id} book={book} index={index} />
      ))}
    </ul>
  );
}
