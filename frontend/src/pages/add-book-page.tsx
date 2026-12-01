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
    <main className="page page-narrow">
      <header className="page-header">
        <h1 className="page-title">Добавить книгу</h1>
      </header>
      <AddBookForm onSaved={() => void navigate('/')} />
      <p className="back-link">
        <Link to="/" className="text-link">
          Назад к списку
        </Link>
      </p>
    </main>
  );
}
