import { describe, expect, it } from 'vitest';
import { BOOK_MESSAGES, type ErrorResponse } from '@reading-list/shared';
import {
  SAVE_FAILED_MESSAGE,
  STATUS_CHANGE_FAILED_MESSAGE,
  isErrorResponse,
  statusChangeErrorMessage,
  toFieldErrors,
} from '../../src/lib/api-errors.ts';

const validationBody: ErrorResponse = {
  code: 'VALIDATION_ERROR',
  message: BOOK_MESSAGES.VALIDATION_SUMMARY,
  details: [
    { field: 'title', message: BOOK_MESSAGES.TITLE_REQUIRED },
    { field: 'author', message: BOOK_MESSAGES.AUTHOR_TOO_LONG },
    { field: '$where', message: BOOK_MESSAGES.UNKNOWN_FIELD },
  ],
};

describe('isErrorResponse', () => {
  it('accepts a contract ErrorResponse', () => {
    expect(isErrorResponse(validationBody)).toBe(true);
  });

  it.each([null, 'text', { message: 'no code' }, { code: 1, message: 'x' }])(
    'rejects %j',
    (value) => {
      expect(isErrorResponse(value)).toBe(false);
    },
  );
});

describe('toFieldErrors', () => {
  it('maps 400 details to field messages and ignores unknown fields', () => {
    expect(toFieldErrors({ status: 400, data: validationBody })).toEqual({
      fieldErrors: {
        title: BOOK_MESSAGES.TITLE_REQUIRED,
        author: BOOK_MESSAGES.AUTHOR_TOO_LONG,
      },
      generalError: null,
    });
  });

  it('uses the server message when a 400 has no known field', () => {
    const body: ErrorResponse = {
      code: 'VALIDATION_ERROR',
      message: 'Проверьте введённые данные.',
    };
    expect(toFieldErrors({ status: 400, data: body })).toEqual({
      fieldErrors: {},
      generalError: 'Проверьте введённые данные.',
    });
  });

  it.each([
    ['a 500', { status: 500, data: { code: 'INTERNAL_ERROR', message: 'x' } }],
    ['a network error', { status: 'FETCH_ERROR', error: 'TypeError: Failed to fetch' }],
    ['a body that is not an ErrorResponse', { status: 400, data: '<html>' }],
    ['an unknown value', new Error('boom')],
  ])('returns the general message for %s', (_name, error) => {
    expect(toFieldErrors(error)).toEqual({ fieldErrors: {}, generalError: SAVE_FAILED_MESSAGE });
  });

  it('has the agreed general message', () => {
    expect(SAVE_FAILED_MESSAGE).toBe(
      'Не удалось сохранить книгу. Проверьте соединение и попробуйте ещё раз.',
    );
  });
});

describe('statusChangeErrorMessage', () => {
  it('says the book was not found for a 404', () => {
    expect(
      statusChangeErrorMessage({
        status: 404,
        data: { code: 'BOOK_NOT_FOUND', message: BOOK_MESSAGES.BOOK_NOT_FOUND },
      }),
    ).toBe(BOOK_MESSAGES.BOOK_NOT_FOUND);
  });

  it.each([
    ['a 500', { status: 500, data: { code: 'INTERNAL_ERROR', message: 'x' } }],
    ['a network error', { status: 'FETCH_ERROR', error: 'TypeError: Failed to fetch' }],
    ['a 400', { status: 400, data: { code: 'VALIDATION_ERROR', message: 'x' } }],
    ['an unknown value', undefined],
  ])('asks to try again for %s', (_name, error) => {
    expect(statusChangeErrorMessage(error)).toBe(STATUS_CHANGE_FAILED_MESSAGE);
  });

  it('has the agreed message', () => {
    expect(STATUS_CHANGE_FAILED_MESSAGE).toBe('Не удалось изменить статус. Попробуйте ещё раз.');
  });
});
