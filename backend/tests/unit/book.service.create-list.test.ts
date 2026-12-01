import { describe, expect, it } from 'vitest';
import { BOOK_MESSAGES } from '@reading-list/shared';
import { createBook, listBooks } from '../../src/services/book.service.ts';
import { AppError } from '../../src/errors/app-error.ts';
import { BookModel } from '../../src/models/book.model.ts';
import { useInMemoryMongo } from '../helpers/mongo.ts';

useInMemoryMongo();

describe('createBook', () => {
  it('rejects invalid input with VALIDATION_ERROR and the rule details, and saves nothing', async () => {
    const error: unknown = await createBook({ title: '   ', author: '' }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      details: [
        { field: 'title', message: BOOK_MESSAGES.TITLE_REQUIRED },
        { field: 'author', message: BOOK_MESSAGES.AUTHOR_REQUIRED },
      ],
    });
    expect(await BookModel.countDocuments()).toBe(0);
  });

  it('saves the trimmed values and returns a Book DTO', async () => {
    const book = await createBook({ title: '  Дюна ', author: ' Фрэнк Герберт ' });

    expect(Object.keys(book).sort()).toEqual(
      ['author', 'createdAt', 'id', 'status', 'title', 'updatedAt'].sort(),
    );
    expect(book).toMatchObject({ title: 'Дюна', author: 'Фрэнк Герберт', status: 'want_to_read' });
    expect(book.id).toMatch(/^[0-9a-f]{24}$/);
    expect(Number.isNaN(Date.parse(book.createdAt))).toBe(false);
    const stored = await BookModel.findById(book.id).orFail();
    expect(stored.title).toBe('Дюна');
  });

  it('saves two books with the same title and author (duplicates are allowed)', async () => {
    await createBook({ title: 'Дюна', author: 'Фрэнк Герберт' });
    await createBook({ title: 'Дюна', author: 'Фрэнк Герберт' });

    expect(await BookModel.countDocuments()).toBe(2);
  });
});

describe('listBooks (BR-9)', () => {
  it('returns an empty list when there are no books', async () => {
    expect(await listBooks()).toEqual({ items: [] });
  });

  it('orders books by createdAt descending', async () => {
    await BookModel.create({
      title: 'Старая',
      author: 'А',
      createdAt: new Date('2026-11-01T10:00:00Z'),
    });
    await BookModel.create({
      title: 'Новая',
      author: 'Б',
      createdAt: new Date('2026-11-20T10:00:00Z'),
    });

    const { items } = await listBooks();

    expect(items.map((b) => b.title)).toEqual(['Новая', 'Старая']);
  });

  it('orders books with the same createdAt by _id descending', async () => {
    const createdAt = new Date('2026-11-24T10:00:00Z');
    const first = await BookModel.create({ title: 'Первая', author: 'А', createdAt });
    const second = await BookModel.create({ title: 'Вторая', author: 'Б', createdAt });

    const { items } = await listBooks();

    expect(second._id.toHexString() > first._id.toHexString()).toBe(true);
    expect(items.map((b) => b.title)).toEqual(['Вторая', 'Первая']);
  });
});

describe('listBooks with a status filter (BR-10)', () => {
  async function seed() {
    const base = Date.parse('2026-11-01T10:00:00Z');
    const rows = [
      { title: 'Читаю 1', status: 'reading' },
      { title: 'Хочу 1', status: 'want_to_read' },
      { title: 'Читаю 2', status: 'reading' },
      { title: 'Хочу 2', status: 'want_to_read' },
    ];
    for (const [index, row] of rows.entries()) {
      await BookModel.create({
        ...row,
        author: 'Автор',
        createdAt: new Date(base + index * 60_000),
      });
    }
  }

  it('returns only books with the given status, newest first', async () => {
    await seed();

    const { items } = await listBooks({ status: 'reading' });

    expect(items.map((b) => b.title)).toEqual(['Читаю 2', 'Читаю 1']);
  });

  it('returns all books when no filter is given', async () => {
    await seed();

    expect((await listBooks({})).items).toHaveLength(4);
    expect((await listBooks()).items).toHaveLength(4);
  });

  it('returns an empty list, not an error, when nothing matches', async () => {
    await seed();

    expect(await listBooks({ status: 'read' })).toEqual({ items: [] });
  });
});
