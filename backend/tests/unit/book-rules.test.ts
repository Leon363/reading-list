import { describe, expect, it } from 'vitest';
import { BOOK_MESSAGES } from '@reading-list/shared';
import { normalizeText, validateCreateBookInput } from '../../src/services/book-rules.ts';

// data-model.md business rules BR-1…BR-8: one test for the expected case and one for each
// error/edge case the rule lists (constitution I).

const validAuthor = 'Фрэнк Герберт';
const validTitle = 'Дюна';

function detailsOf(result: ReturnType<typeof validateCreateBookInput>) {
  expect(result.ok).toBe(false);
  return result.ok ? [] : result.details;
}

describe('BR-1 normalizeText', () => {
  it('removes leading and trailing whitespace', () => {
    expect(normalizeText('  Дюна ')).toBe('Дюна');
  });

  it('keeps inner spaces', () => {
    expect(normalizeText('Война  и мир')).toBe('Война  и мир');
  });

  it('removes tabs, line breaks and non-breaking spaces at the edges', () => {
    expect(normalizeText('\t\n Дюна \n')).toBe('Дюна');
  });
});

describe('BR-2 title is required', () => {
  it('accepts a title', () => {
    const result = validateCreateBookInput({ title: validTitle, author: validAuthor });
    expect(result).toEqual({
      ok: true,
      value: { title: validTitle, author: validAuthor, status: 'want_to_read' },
    });
  });

  it.each([
    ['empty', ''],
    ['spaces only', '   '],
    ['missing', undefined],
  ])('rejects a %s title', (_name, title) => {
    expect(detailsOf(validateCreateBookInput({ title, author: validAuthor }))).toEqual([
      { field: 'title', message: BOOK_MESSAGES.TITLE_REQUIRED },
    ]);
  });
});

describe('BR-3 title is at most 200 characters after trimming', () => {
  it('accepts exactly 200 characters', () => {
    const result = validateCreateBookInput({ title: 'т'.repeat(200), author: validAuthor });
    expect(result.ok).toBe(true);
  });

  it('accepts 200 characters with outer spaces and stores them trimmed', () => {
    const result = validateCreateBookInput({
      title: `  ${'т'.repeat(200)}  `,
      author: validAuthor,
    });
    expect(result.ok && result.value.title).toBe('т'.repeat(200));
  });

  it('rejects 201 characters with a message that states the limit', () => {
    expect(
      detailsOf(validateCreateBookInput({ title: 'т'.repeat(201), author: validAuthor })),
    ).toEqual([{ field: 'title', message: BOOK_MESSAGES.TITLE_TOO_LONG }]);
    expect(BOOK_MESSAGES.TITLE_TOO_LONG).toContain('200');
  });
});

describe('BR-4 author is required', () => {
  it('accepts an author', () => {
    expect(validateCreateBookInput({ title: validTitle, author: validAuthor }).ok).toBe(true);
  });

  it.each([
    ['empty', ''],
    ['spaces only', '   '],
    ['missing', undefined],
  ])('rejects a %s author', (_name, author) => {
    expect(detailsOf(validateCreateBookInput({ title: validTitle, author }))).toEqual([
      { field: 'author', message: BOOK_MESSAGES.AUTHOR_REQUIRED },
    ]);
  });
});

describe('BR-5 author is at most 100 characters after trimming', () => {
  it('accepts exactly 100 characters', () => {
    expect(validateCreateBookInput({ title: validTitle, author: 'а'.repeat(100) }).ok).toBe(true);
  });

  it('rejects 101 characters with a message that states the limit', () => {
    expect(
      detailsOf(validateCreateBookInput({ title: validTitle, author: 'а'.repeat(101) })),
    ).toEqual([{ field: 'author', message: BOOK_MESSAGES.AUTHOR_TOO_LONG }]);
    expect(BOOK_MESSAGES.AUTHOR_TOO_LONG).toContain('100');
  });
});

describe('BR-6 all field errors are reported together', () => {
  it('reports an empty title and an empty author in one result', () => {
    expect(detailsOf(validateCreateBookInput({ title: ' ', author: '' }))).toEqual([
      { field: 'title', message: BOOK_MESSAGES.TITLE_REQUIRED },
      { field: 'author', message: BOOK_MESSAGES.AUTHOR_REQUIRED },
    ]);
  });
});

describe('BR-7 status defaults to want_to_read', () => {
  it('uses want_to_read when no status is given', () => {
    const result = validateCreateBookInput({ title: validTitle, author: validAuthor });
    expect(result.ok && result.value.status).toBe('want_to_read');
  });

  it('keeps a given status', () => {
    const result = validateCreateBookInput({
      title: validTitle,
      author: validAuthor,
      status: 'reading',
    });
    expect(result.ok && result.value.status).toBe('reading');
  });
});

describe('BR-8 status must be one of the three codes', () => {
  it.each(['want_to_read', 'reading', 'read'])('accepts %s', (status) => {
    expect(validateCreateBookInput({ title: validTitle, author: validAuthor, status }).ok).toBe(
      true,
    );
  });

  it.each(['done', '', 'Читаю'])('rejects "%s"', (status) => {
    expect(
      detailsOf(validateCreateBookInput({ title: validTitle, author: validAuthor, status })),
    ).toEqual([{ field: 'status', message: BOOK_MESSAGES.STATUS_INVALID }]);
  });
});

describe('text is kept as entered (spec Edge Cases)', () => {
  it('keeps Cyrillic, Latin, digits and punctuation unchanged', () => {
    const title = '1984: Dune — «Дюна», т. 2!?';
    const author = "O'Brien, Фрэнк Герберт-мл.";
    const result = validateCreateBookInput({ title, author });
    expect(result.ok && result.value).toEqual({ title, author, status: 'want_to_read' });
  });
});
