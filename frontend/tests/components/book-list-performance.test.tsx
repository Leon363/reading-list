import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BOOK_STATUSES } from '@reading-list/shared';
import { renderApp } from '../render-app.tsx';
import { makeBook, seedBooks } from '../msw/handlers.ts';

// SC-003: after the user selects a filter, the matching books are shown in under 1 second for a
// list of up to 500 books. jsdom timing depends on the machine; the backend test is the gate.
describe('filter performance with 500 books (SC-003)', () => {
  it('shows the matching books in under 1000 ms after choosing a filter', async () => {
    seedBooks(
      Array.from({ length: 500 }, (_, index) =>
        makeBook({
          title: `Книга ${String(index)}`,
          status: BOOK_STATUSES[index % BOOK_STATUSES.length] ?? 'want_to_read',
        }),
      ),
    );
    const user = userEvent.setup();
    renderApp('/');
    const list = await screen.findByRole('list', { name: 'Список книг' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(500);

    // Role queries over 500 items are slow in jsdom (they compute accessibility for the whole
    // tree on every retry), so the timed part uses a plain DOM query to measure the app, not
    // the test library.
    const readingRadio = screen.getByRole('radio', { name: 'Читаю' });
    const started = performance.now();
    await user.click(readingRadio);
    await waitFor(
      () => {
        expect(document.querySelectorAll('ul[aria-label="Список книг"] > li')).toHaveLength(167);
      },
      { interval: 10 },
    );
    const elapsed = performance.now() - started;

    expect(elapsed).toBeLessThan(1000);
  }, 30_000);
});
