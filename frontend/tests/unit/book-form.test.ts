import { describe, expect, it } from 'vitest';
import { BOOK_MESSAGES } from '@reading-list/shared';
import {
  normalizeText,
  toCreateBookRequest,
  validateBookDraft,
  type BookDraft,
} from '../../src/lib/book-form.ts';

// The same rules as the backend (data-model.md BR-1…BR-6) for instant feedback in the form.

function draft(overrides: Partial<BookDraft> = {}): BookDraft {
  return { title: 'Дюна', author: 'Фрэнк Герберт', status: 'want_to_read', ...overrides };
}

describe('normalizeText (BR-1)', () => {
  it('removes outer whitespace and keeps inner spaces', () => {
    expect(normalizeText('  Война  и мир ')).toBe('Война  и мир');
  });
});

describe('validateBookDraft', () => {
  it('returns no errors for a valid draft', () => {
    expect(validateBookDraft(draft())).toEqual({});
  });

  it.each(['', '   '])('BR-2: requires a title (%j)', (title) => {
    expect(validateBookDraft(draft({ title }))).toEqual({ title: BOOK_MESSAGES.TITLE_REQUIRED });
  });

  it('BR-3: accepts 200 title characters (also with outer spaces), rejects 201', () => {
    expect(validateBookDraft(draft({ title: 'т'.repeat(200) }))).toEqual({});
    expect(validateBookDraft(draft({ title: ` ${'т'.repeat(200)} ` }))).toEqual({});
    expect(validateBookDraft(draft({ title: 'т'.repeat(201) }))).toEqual({
      title: BOOK_MESSAGES.TITLE_TOO_LONG,
    });
  });

  it.each(['', '   '])('BR-4: requires an author (%j)', (author) => {
    expect(validateBookDraft(draft({ author }))).toEqual({ author: BOOK_MESSAGES.AUTHOR_REQUIRED });
  });

  it('BR-5: accepts 100 author characters, rejects 101', () => {
    expect(validateBookDraft(draft({ author: 'а'.repeat(100) }))).toEqual({});
    expect(validateBookDraft(draft({ author: 'а'.repeat(101) }))).toEqual({
      author: BOOK_MESSAGES.AUTHOR_TOO_LONG,
    });
  });

  it('BR-6: reports both fields together', () => {
    expect(validateBookDraft(draft({ title: '', author: ' ' }))).toEqual({
      title: BOOK_MESSAGES.TITLE_REQUIRED,
      author: BOOK_MESSAGES.AUTHOR_REQUIRED,
    });
  });
});

describe('toCreateBookRequest', () => {
  it('sends trimmed values and the chosen status', () => {
    expect(toCreateBookRequest(draft({ title: ' Дюна ', status: 'reading' }))).toEqual({
      title: 'Дюна',
      author: 'Фрэнк Герберт',
      status: 'reading',
    });
  });

  it('sends want_to_read when no status was chosen (BR-7)', () => {
    expect(toCreateBookRequest(draft({ status: '' })).status).toBe('want_to_read');
  });
});
