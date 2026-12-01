import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../render-app.tsx';
import {
  failNext,
  getRequests,
  getServerBooks,
  makeBook,
  seedBooks,
  setResponseDelay,
} from '../msw/handlers.ts';

// User story 3: change the status of a book (US3-1…US3-4, FR-014, FR-017, FR-018, SC-002).

const STATUS_CHANGE_FAILED = 'Не удалось изменить статус. Попробуйте ещё раз.';

function statusSelect(title: string) {
  return screen.getByRole('combobox', { name: `Статус книги «${title}»` });
}

function itemOf(title: string) {
  const item = statusSelect(title).closest('li');
  if (item === null) throw new Error(`no list item for ${title}`);
  return item;
}

async function shownTitles(): Promise<string[]> {
  const list = await screen.findByRole('list', { name: 'Список книг' });
  return within(list)
    .getAllByRole('listitem')
    .map((item) => item.querySelector('.book-title')?.textContent ?? '');
}

describe('changing the status of a book', () => {
  it('gives every book a labeled status control (FR-018)', async () => {
    seedBooks([makeBook({ title: 'Дюна' }), makeBook({ title: 'Солярис' })]);
    renderApp('/');

    expect(await screen.findByRole('combobox', { name: 'Статус книги «Дюна»' })).toBeVisible();
    expect(statusSelect('Солярис')).toBeVisible();
  });

  it('saves a new status and keeps title, author and position (US3-1)', async () => {
    seedBooks([
      makeBook({ title: 'Дюна', author: 'Фрэнк Герберт', status: 'want_to_read' }),
      makeBook({ title: 'Солярис', author: 'Станислав Лем' }),
    ]);
    const user = userEvent.setup();
    renderApp('/');
    expect(await shownTitles()).toEqual(['Солярис', 'Дюна']);

    await user.selectOptions(statusSelect('Дюна'), 'Читаю');

    await waitFor(() => {
      expect(statusSelect('Дюна')).toBeEnabled();
    });
    expect(statusSelect('Дюна')).toHaveDisplayValue('Читаю');
    expect(within(itemOf('Дюна')).getByText(/Фрэнк Герберт/)).toBeInTheDocument();
    expect(await shownTitles()).toEqual(['Солярис', 'Дюна']);
    expect(getRequests('PATCH')).toHaveLength(1);
    expect(getRequests('PATCH')[0]?.body).toEqual({ status: 'reading' });
    expect(getServerBooks().find((b) => b.title === 'Дюна')?.status).toBe('reading');
  });

  it('moves the book out of the current filter and into the new one (US3-2)', async () => {
    seedBooks([
      makeBook({ title: 'Дюна', status: 'reading' }),
      makeBook({ title: 'Солярис', status: 'reading' }),
    ]);
    const user = userEvent.setup();
    renderApp('/?status=reading');
    expect(await shownTitles()).toEqual(['Солярис', 'Дюна']);

    await user.selectOptions(statusSelect('Дюна'), 'Прочитано');

    await waitFor(async () => {
      expect(await shownTitles()).toEqual(['Солярис']);
    });
    await user.click(screen.getByRole('radio', { name: 'Прочитано' }));
    await waitFor(async () => {
      expect(await shownTitles()).toEqual(['Дюна']);
    });
  });

  it('shows the chosen value, disables the control and «Сохраняется…» while saving', async () => {
    seedBooks([makeBook({ title: 'Дюна', status: 'want_to_read' })]);
    setResponseDelay(200);
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByRole('combobox', { name: 'Статус книги «Дюна»' });

    await user.selectOptions(statusSelect('Дюна'), 'Читаю');

    expect(statusSelect('Дюна')).toBeDisabled();
    expect(statusSelect('Дюна')).toHaveDisplayValue('Читаю');
    expect(within(itemOf('Дюна')).getByText('Сохраняется…')).toBeInTheDocument();
    await waitFor(() => {
      expect(statusSelect('Дюна')).toBeEnabled();
    });
    expect(screen.queryByText('Сохраняется…')).not.toBeInTheDocument();
  });

  it('sends nothing when the book already has the chosen status', async () => {
    seedBooks([makeBook({ title: 'Дюна', status: 'reading' })]);
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByRole('combobox', { name: 'Статус книги «Дюна»' });

    await user.selectOptions(statusSelect('Дюна'), 'Читаю');

    expect(getRequests('PATCH')).toHaveLength(0);
    expect(statusSelect('Дюна')).toBeEnabled();
  });

  it.each([
    ['a 500 response', 500 as const],
    ['a network error', 'network' as const],
  ])(
    'after %s shows an error and the last saved status (US3-4, FR-014)',
    async (_name, failure) => {
      seedBooks([makeBook({ title: 'Дюна', status: 'want_to_read' })]);
      failNext('PATCH', failure);
      const user = userEvent.setup();
      renderApp('/');
      await screen.findByRole('combobox', { name: 'Статус книги «Дюна»' });

      await user.selectOptions(statusSelect('Дюна'), 'Прочитано');

      const alert = await within(itemOf('Дюна')).findByRole('alert');
      expect(alert).toHaveTextContent(STATUS_CHANGE_FAILED);
      expect(statusSelect('Дюна')).toHaveDisplayValue('Хочу прочитать');
      expect(statusSelect('Дюна')).toHaveAccessibleDescription(STATUS_CHANGE_FAILED);
      expect(getServerBooks()[0]?.status).toBe('want_to_read');
    },
  );

  it('clears the error after a later successful change', async () => {
    seedBooks([makeBook({ title: 'Дюна', status: 'want_to_read' })]);
    failNext('PATCH', 500);
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByRole('combobox', { name: 'Статус книги «Дюна»' });

    await user.selectOptions(statusSelect('Дюна'), 'Прочитано');
    await within(itemOf('Дюна')).findByRole('alert');
    await user.selectOptions(statusSelect('Дюна'), 'Прочитано');

    await waitFor(() => {
      expect(statusSelect('Дюна')).toHaveDisplayValue('Прочитано');
    });
    expect(within(itemOf('Дюна')).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows «Книга не найдена.» for a 404 and loads the list again', async () => {
    seedBooks([makeBook({ title: 'Дюна' })]);
    failNext('PATCH', 404);
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByRole('combobox', { name: 'Статус книги «Дюна»' });
    const loadsBefore = getRequests('GET').length;

    await user.selectOptions(statusSelect('Дюна'), 'Читаю');

    expect(await screen.findByText('Книга не найдена.')).toBeInTheDocument();
    await waitFor(() => {
      expect(getRequests('GET').length).toBeGreaterThan(loadsBefore);
    });
  });

  it('can be reached and changed with the keyboard only (FR-017, SC-002)', async () => {
    seedBooks([makeBook({ title: 'Дюна', status: 'want_to_read' })]);
    const user = userEvent.setup();
    renderApp('/');
    const select = await screen.findByRole('combobox', { name: 'Статус книги «Дюна»' });

    // Tab moves through the page controls until the status control has the focus.
    for (let step = 0; step < 10 && document.activeElement !== select; step += 1) {
      await user.tab();
    }
    expect(select).toHaveFocus();
    await user.selectOptions(select, 'Читаю');

    await waitFor(() => {
      expect(getServerBooks()[0]?.status).toBe('reading');
    });
  });
});
