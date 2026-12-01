import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BOOK_MESSAGES } from '@reading-list/shared';
import { renderApp } from '../render-app.tsx';
import { failNext, getRequests, makeBook, seedBooks, setResponseDelay } from '../msw/handlers.ts';
import { SAVE_FAILED_MESSAGE } from '../../src/lib/api-errors.ts';

// User story 1: add a book (spec US1-1…US1-4, Edge Cases, FR-004, FR-014, FR-017, FR-018).

function titleInput() {
  return screen.getByLabelText('Название');
}
function authorInput() {
  return screen.getByLabelText('Автор');
}
function saveButton() {
  return screen.getByRole('button', { name: 'Сохранить' });
}

async function fillForm(user: ReturnType<typeof userEvent.setup>, title: string, author: string) {
  if (title !== '') await user.type(titleInput(), title);
  if (author !== '') await user.type(authorInput(), author);
}

describe('add-book page', () => {
  it('adds a book, returns to the list and shows it first (US1-1)', async () => {
    seedBooks([makeBook({ title: 'Старая книга', author: 'Кто-то' })]);
    const user = userEvent.setup();
    const { router } = renderApp('/books/new');

    await fillForm(user, 'Мастер и Маргарита', 'Михаил Булгаков');
    await user.selectOptions(screen.getByLabelText('Статус'), 'Хочу прочитать');
    await user.click(saveButton());

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
    const items = await screen.findAllByRole('listitem');
    const first = items[0];
    if (first === undefined) throw new Error('the list is empty');
    expect(within(first).getByText('Мастер и Маргарита')).toBeInTheDocument();
    expect(within(first).getByText(/Михаил Булгаков/)).toBeInTheDocument();
    expect(within(first).getByRole('combobox')).toHaveDisplayValue('Хочу прочитать');
  });

  it('uses «Хочу прочитать» when the status is not changed (US1-2)', async () => {
    const user = userEvent.setup();
    renderApp('/books/new');

    expect(screen.getByLabelText('Статус')).toHaveDisplayValue('Хочу прочитать');
    await fillForm(user, 'Дюна', 'Фрэнк Герберт');
    await user.click(saveButton());

    await waitFor(() => {
      expect(getRequests('POST')).toHaveLength(1);
    });
    expect(getRequests('POST')[0]?.body).toEqual({
      title: 'Дюна',
      author: 'Фрэнк Герберт',
      status: 'want_to_read',
    });
  });

  it.each([
    ['an empty title', '', 'Фрэнк Герберт', 'Название', BOOK_MESSAGES.TITLE_REQUIRED],
    ['a spaces-only title', '   ', 'Фрэнк Герберт', 'Название', BOOK_MESSAGES.TITLE_REQUIRED],
    ['an empty author', 'Дюна', '', 'Автор', BOOK_MESSAGES.AUTHOR_REQUIRED],
    ['a spaces-only author', 'Дюна', '   ', 'Автор', BOOK_MESSAGES.AUTHOR_REQUIRED],
  ])(
    'does not send %s, shows the message next to the field and focuses it (US1-3)',
    async (_name, title, author, label, message) => {
      const user = userEvent.setup();
      const { router } = renderApp('/books/new');

      await fillForm(user, title, author);
      await user.click(saveButton());

      const field = screen.getByLabelText(label);
      expect(field).toHaveAttribute('aria-invalid', 'true');
      expect(field).toHaveAccessibleDescription(message);
      expect(field).toHaveFocus();
      expect(getRequests('POST')).toHaveLength(0);
      expect(router.state.location.pathname).toBe('/books/new');
    },
  );

  it('shows both messages and focuses the title when both fields are empty', async () => {
    const user = userEvent.setup();
    renderApp('/books/new');

    await user.click(saveButton());

    expect(titleInput()).toHaveAccessibleDescription(BOOK_MESSAGES.TITLE_REQUIRED);
    expect(authorInput()).toHaveAccessibleDescription(BOOK_MESSAGES.AUTHOR_REQUIRED);
    expect(titleInput()).toHaveFocus();
  });

  it('clears a field message when the field is edited', async () => {
    const user = userEvent.setup();
    renderApp('/books/new');

    await user.click(saveButton());
    await user.type(titleInput(), 'Д');

    expect(titleInput()).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText(BOOK_MESSAGES.TITLE_REQUIRED)).not.toBeInTheDocument();
    expect(authorInput()).toHaveAccessibleDescription(BOOK_MESSAGES.AUTHOR_REQUIRED);
  });

  it('shows the server field messages from a 400 response', async () => {
    failNext('POST', 400, {
      code: 'VALIDATION_ERROR',
      message: BOOK_MESSAGES.VALIDATION_SUMMARY,
      details: [{ field: 'title', message: 'Сообщение сервера о названии.' }],
    });
    const user = userEvent.setup();
    const { router } = renderApp('/books/new');

    await fillForm(user, 'Дюна', 'Фрэнк Герберт');
    await user.click(saveButton());

    await waitFor(() => {
      expect(titleInput()).toHaveAccessibleDescription('Сообщение сервера о названии.');
    });
    expect(router.state.location.pathname).toBe('/books/new');
  });

  it.each([
    ['a 500 response', 500 as const],
    ['a network error', 'network' as const],
  ])(
    'after %s shows the general error, stays on the page and keeps the values (FR-014)',
    async (_name, failure) => {
      failNext('POST', failure);
      const user = userEvent.setup();
      const { router } = renderApp('/books/new');

      await fillForm(user, 'Дюна', 'Фрэнк Герберт');
      await user.selectOptions(screen.getByLabelText('Статус'), 'Читаю');
      await user.click(saveButton());

      expect(await screen.findByRole('alert')).toHaveTextContent(SAVE_FAILED_MESSAGE);
      expect(router.state.location.pathname).toBe('/books/new');
      expect(titleInput()).toHaveValue('Дюна');
      expect(authorInput()).toHaveValue('Фрэнк Герберт');
      expect(screen.getByLabelText('Статус')).toHaveDisplayValue('Читаю');
      // FR-018: the general error is linked to the action it describes.
      expect(saveButton()).toHaveAccessibleDescription(SAVE_FAILED_MESSAGE);
    },
  );

  it('does not describe «Сохранить» with an error when there is none (FR-018)', () => {
    renderApp('/books/new');

    expect(saveButton()).not.toHaveAttribute('aria-describedby');
  });

  it('creates only one book on a double click (Edge Cases)', async () => {
    setResponseDelay(50);
    const user = userEvent.setup();
    const { router } = renderApp('/books/new');

    await fillForm(user, 'Дюна', 'Фрэнк Герберт');
    await user.dblClick(saveButton());

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
    expect(getRequests('POST')).toHaveLength(1);
  });

  it('disables «Сохранить» while saving', async () => {
    setResponseDelay(100);
    const user = userEvent.setup();
    renderApp('/books/new');

    await fillForm(user, 'Дюна', 'Фрэнк Герберт');
    await user.click(saveButton());

    expect(saveButton()).toBeDisabled();
  });

  it('returns to the list with «Назад к списку»', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/books/new');

    await user.click(screen.getByRole('link', { name: 'Назад к списку' }));

    expect(router.state.location.pathname).toBe('/');
  });

  it('opens the add-book page from the list with «Добавить книгу»', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/');

    await user.click(screen.getByRole('link', { name: 'Добавить книгу' }));

    expect(router.state.location.pathname).toBe('/books/new');
  });

  it('works with the keyboard only (FR-017)', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/books/new');

    await user.tab();
    expect(titleInput()).toHaveFocus();
    await user.keyboard('Дюна');
    await user.tab();
    expect(authorInput()).toHaveFocus();
    await user.keyboard('Фрэнк Герберт');
    await user.tab();
    expect(screen.getByLabelText('Статус')).toHaveFocus();
    await user.tab();
    expect(saveButton()).toHaveFocus();
    await user.keyboard('{Enter}');

    // Save, navigation and the list reload are three async steps; give them room on a busy
    // machine (this test once timed out at the default 1 s during a full run).
    await waitFor(
      () => {
        expect(router.state.location.pathname).toBe('/');
      },
      { timeout: 3000 },
    );
    expect(await screen.findByText('Дюна', {}, { timeout: 3000 })).toBeInTheDocument();
  });
});

describe('book list loading (US1 list part)', () => {
  it('shows a load error with «Повторить», and retrying loads the list', async () => {
    seedBooks([makeBook({ title: 'Дюна', author: 'Фрэнк Герберт' })]);
    failNext('GET', 500);
    const user = userEvent.setup();
    renderApp('/');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Не удалось загрузить список книг.');

    await user.click(within(alert).getByRole('button', { name: 'Повторить' }));

    expect(await screen.findByText('Дюна')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows each book with its title, author and status as text (FR-007, FR-019)', async () => {
    seedBooks([makeBook({ title: 'Дюна', author: 'Фрэнк Герберт', status: 'reading' })]);
    renderApp('/');

    const item = await screen.findByRole('listitem');
    expect(within(item).getByText('Дюна')).toBeInTheDocument();
    expect(within(item).getByText(/Фрэнк Герберт/)).toBeInTheDocument();
    // The status is shown as the text of the status control (FR-019).
    expect(within(item).getByRole('combobox')).toHaveDisplayValue('Читаю');
  });
});
