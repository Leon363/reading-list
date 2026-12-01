import { describe, expect, it } from 'vitest';
import { BOOK_MESSAGES } from '@reading-list/shared';
import {
  addBookFormReducer,
  fieldChanged,
  initialAddBookFormState,
  saveFailed,
  saveSucceeded,
  serverErrorsReceived,
  validationFailed,
  type AddBookFormState,
} from '../../src/store/add-book-form-slice.ts';

// data-model.md BR-13 and "Frontend state": the add-book form draft and its errors.

const filled: AddBookFormState = {
  ...initialAddBookFormState,
  title: 'Дюна',
  author: 'Фрэнк Герберт',
  status: 'reading',
};

describe('addBookForm slice (BR-13)', () => {
  it('starts empty with the default status', () => {
    expect(initialAddBookFormState).toEqual({
      title: '',
      author: '',
      status: 'want_to_read',
      fieldErrors: {},
      generalError: null,
    });
  });

  it('stores an edited value and clears only that field error', () => {
    const withErrors: AddBookFormState = {
      ...filled,
      fieldErrors: { title: BOOK_MESSAGES.TITLE_REQUIRED, author: BOOK_MESSAGES.AUTHOR_REQUIRED },
    };

    const state = addBookFormReducer(withErrors, fieldChanged('title', 'Дюна 2'));

    expect(state.title).toBe('Дюна 2');
    expect(state.fieldErrors).toEqual({ author: BOOK_MESSAGES.AUTHOR_REQUIRED });
  });

  it('stores a chosen status', () => {
    expect(addBookFormReducer(filled, fieldChanged('status', 'read')).status).toBe('read');
  });

  it('sets field errors after a failed client check and clears the general error', () => {
    const state = addBookFormReducer(
      { ...filled, generalError: 'старая ошибка' },
      validationFailed({ title: BOOK_MESSAGES.TITLE_REQUIRED }),
    );

    expect(state.fieldErrors).toEqual({ title: BOOK_MESSAGES.TITLE_REQUIRED });
    expect(state.generalError).toBeNull();
    expect(state.title).toBe('Дюна');
  });

  it('sets field errors from a VALIDATION_ERROR response and keeps the draft', () => {
    const state = addBookFormReducer(
      filled,
      serverErrorsReceived({ fieldErrors: { title: 'Сообщение сервера' }, generalError: null }),
    );

    expect(state.fieldErrors).toEqual({ title: 'Сообщение сервера' });
    expect(state).toMatchObject({ title: 'Дюна', author: 'Фрэнк Герберт', status: 'reading' });
  });

  it('keeps the draft values after a failed save and stores the general message', () => {
    const state = addBookFormReducer(filled, saveFailed('Не удалось сохранить книгу.'));

    expect(state).toMatchObject({
      title: 'Дюна',
      author: 'Фрэнк Герберт',
      status: 'reading',
      generalError: 'Не удалось сохранить книгу.',
    });
  });

  it('resets the draft after a successful save', () => {
    const state = addBookFormReducer(
      { ...filled, fieldErrors: { title: 'x' }, generalError: 'y' },
      saveSucceeded(),
    );

    expect(state).toEqual(initialAddBookFormState);
  });
});
