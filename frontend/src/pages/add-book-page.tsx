import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { AddBookForm } from '../components/add-book-form.tsx';

/** "/books/new": after a successful save the list opens with «Все» selected (research R5). */
export function AddBookPage() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Добавить книгу — Список книг';
  }, []);

  return (
    <main>
      <h1>Добавить книгу</h1>
      <AddBookForm onSaved={() => void navigate('/')} />
      <p>
        <Link to="/">Назад к списку</Link>
      </p>
    </main>
  );
}
