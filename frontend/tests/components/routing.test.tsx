import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { renderApp } from '../render-app.tsx';

describe('routing', () => {
  it('shows the book list page at /', async () => {
    renderApp('/');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Список книг' }),
    ).toBeInTheDocument();
  });

  it('shows the add-book page at /books/new', async () => {
    renderApp('/books/new');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Добавить книгу' }),
    ).toBeInTheDocument();
  });

  it('shows a not-found page with a link back to the list for an unknown address', async () => {
    renderApp('/unknown-page');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Страница не найдена' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'К списку книг' })).toHaveAttribute('href', '/');
  });
});
