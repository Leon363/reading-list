import { describe, expect, it } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Book } from '@reading-list/shared';
import { renderApp } from '../render-app.tsx';
import { getRequests, makeBook, seedBooks } from '../msw/handlers.ts';

// User story 2: view the list and filter it by status (US2-1…US2-7, FR-009a, FR-010, FR-013).

function seedFive(): Book[] {
  // makeBook gives each book a later createdAt, so the last one is the newest.
  const books = [
    makeBook({ title: 'Хочу А', status: 'want_to_read' }),
    makeBook({ title: 'Читаю А', status: 'reading' }),
    makeBook({ title: 'Хочу Б', status: 'want_to_read' }),
    makeBook({ title: 'Прочитано А', status: 'read' }),
    makeBook({ title: 'Читаю Б', status: 'reading' }),
  ];
  seedBooks(books);
  return books;
}

async function shownTitles(): Promise<string[]> {
  const list = await screen.findByRole('list', { name: 'Список книг' });
  return within(list)
    .getAllByRole('listitem')
    .map((item) => item.querySelector('.book-title')?.textContent ?? '');
}

function filterGroup() {
  return screen.getByRole('group', { name: 'Показать' });
}

function radio(name: string) {
  return within(filterGroup()).getByRole('radio', { name });
}

describe('book list page', () => {
  it('shows an empty-list message with a link to add the first book (US2-4)', async () => {
    renderApp('/');

    expect(await screen.findByText('Список пуст.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Добавьте первую книгу' })).toHaveAttribute(
      'href',
      '/books/new',
    );
  });

  it('shows all books newest first with «Все» selected (US2-5)', async () => {
    seedFive();
    renderApp('/');

    expect(await shownTitles()).toEqual(['Читаю Б', 'Прочитано А', 'Хочу Б', 'Читаю А', 'Хочу А']);
    expect(radio('Все')).toBeChecked();
  });

  it('shows exactly the «Читаю» books when that filter is chosen (US2-1)', async () => {
    seedFive();
    const user = userEvent.setup();
    const { router } = renderApp('/');
    await shownTitles();

    await user.click(radio('Читаю'));

    await waitFor(async () => {
      expect(await shownTitles()).toEqual(['Читаю Б', 'Читаю А']);
    });
    expect(router.state.location.search).toBe('?status=reading');
  });

  it('shows all books again with «Все» (US2-2)', async () => {
    seedFive();
    const user = userEvent.setup();
    renderApp('/?status=reading');
    await waitFor(async () => {
      expect(await shownTitles()).toHaveLength(2);
    });

    await user.click(radio('Все'));

    await waitFor(async () => {
      expect(await shownTitles()).toHaveLength(5);
    });
  });

  it('shows a no-match message when no book has the status (US2-3)', async () => {
    seedBooks([makeBook({ title: 'Дюна', status: 'reading' })]);
    const user = userEvent.setup();
    renderApp('/');
    await shownTitles();

    await user.click(radio('Прочитано'));

    expect(await screen.findByText('Нет книг со статусом «Прочитано».')).toBeInTheDocument();
    expect(screen.queryByText('Список пуст.')).not.toBeInTheDocument();
  });

  it('opens with the filter from the address (US2-6)', async () => {
    seedFive();
    renderApp('/?status=reading');

    await waitFor(async () => {
      expect(await shownTitles()).toEqual(['Читаю Б', 'Читаю А']);
    });
    expect(radio('Читаю')).toBeChecked();
  });

  it('moves between filters with Back and Forward (US2-7, FR-009a)', async () => {
    seedFive();
    const user = userEvent.setup();
    const { router } = renderApp('/');
    await shownTitles();

    await user.click(radio('Читаю'));
    await user.click(radio('Прочитано'));
    await act(async () => {
      await router.navigate(-1);
    });

    expect(radio('Читаю')).toBeChecked();
    await waitFor(async () => {
      expect(await shownTitles()).toEqual(['Читаю Б', 'Читаю А']);
    });

    await act(async () => {
      await router.navigate(1);
    });

    expect(radio('Прочитано')).toBeChecked();
    await waitFor(async () => {
      expect(await shownTitles()).toEqual(['Прочитано А']);
    });
  });

  it('opens with «Все» and no error for an unknown filter value', async () => {
    seedFive();
    renderApp('/?status=unknown');

    expect(await shownTitles()).toHaveLength(5);
    expect(radio('Все')).toBeChecked();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(getRequests('GET').every((r) => !r.url.includes('status='))).toBe(true);
  });

  it('loads the list again from the server after a filter change (FR-013)', async () => {
    seedFive();
    const user = userEvent.setup();
    renderApp('/');
    await shownTitles();

    await user.click(radio('Читаю'));

    await waitFor(() => {
      expect(getRequests('GET').some((r) => r.url.endsWith('/api/books?status=reading'))).toBe(
        true,
      );
    });
  });

  it('is a labeled radio group that works with Tab and arrow keys (FR-017, FR-018)', async () => {
    seedFive();
    const user = userEvent.setup();
    const { router } = renderApp('/');
    await shownTitles();

    radio('Все').focus();
    await user.keyboard('{ArrowRight}');
    expect(radio('Хочу прочитать')).toBeChecked();
    await user.keyboard('{ArrowRight}');

    expect(radio('Читаю')).toBeChecked();
    expect(router.state.location.search).toBe('?status=reading');
    await waitFor(async () => {
      expect(await shownTitles()).toEqual(['Читаю Б', 'Читаю А']);
    });
  });
});
