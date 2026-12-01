import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../render-app.tsx';
import { getServerBooks } from '../msw/handlers.ts';

// SC-006, FR-017, FR-018: add a book, filter the list and change a status with the keyboard
// only. Every control is found by its role and accessible name.

type User = ReturnType<typeof userEvent.setup>;

/** Presses Tab until the element has the focus (fails after 20 presses). */
async function tabTo(user: User, element: HTMLElement): Promise<void> {
  for (let step = 0; step < 20 && document.activeElement !== element; step += 1) {
    await user.tab();
  }
  expect(element).toHaveFocus();
}

describe('keyboard-only flow (SC-006)', () => {
  it('adds a book, filters the list and changes the status without a mouse', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/');
    await screen.findByText('Список пуст.');

    // 1. Open the add-book page.
    await tabTo(user, screen.getAllByRole('link', { name: 'Добавить книгу' })[0] as HTMLElement);
    await user.keyboard('{Enter}');
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/books/new');
    });

    // 2. Fill in the form and save with Enter.
    await tabTo(user, screen.getByRole('textbox', { name: 'Название' }));
    await user.keyboard('Дюна');
    await tabTo(user, screen.getByRole('textbox', { name: 'Автор' }));
    await user.keyboard('Фрэнк Герберт');
    await tabTo(user, screen.getByRole('button', { name: 'Сохранить' }));
    await user.keyboard('{Enter}');

    // 3. Back on the list, choose the filter «Хочу прочитать» with the arrow keys.
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
    await screen.findByRole('combobox', { name: 'Статус книги «Дюна»' });
    await tabTo(user, screen.getByRole('radio', { name: 'Все' }));
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Хочу прочитать' })).toBeChecked();
    await waitFor(() => {
      expect(router.state.location.search).toBe('?status=want_to_read');
    });

    // 4. Change the status: the native select is reached with Tab. jsdom does not implement
    //    arrow keys on a native <select> (browsers do), so the value is chosen with
    //    selectOptions on the focused control; the real arrow-key pass is quickstart #15 (T074).
    const select = await screen.findByRole('combobox', { name: 'Статус книги «Дюна»' });
    await tabTo(user, select);
    await user.selectOptions(select, 'Читаю');

    await waitFor(() => {
      expect(getServerBooks()[0]?.status).toBe('reading');
    });
  });
});
