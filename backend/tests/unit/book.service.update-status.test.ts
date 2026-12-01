import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/errors/app-error.ts';
import { BookModel } from '../../src/models/book.model.ts';
import { createBook, listBooks, updateBookStatus } from '../../src/services/book.service.ts';
import { useInMemoryMongo } from '../helpers/mongo.ts';

useInMemoryMongo();

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('updateBookStatus', () => {
  it('changes the status and keeps title, author and createdAt (FR-012)', async () => {
    const book = await createBook({ title: 'Дюна', author: 'Фрэнк Герберт' });
    await pause(5);

    const updated = await updateBookStatus(book.id, 'reading');

    expect(updated).toMatchObject({
      id: book.id,
      title: 'Дюна',
      author: 'Фрэнк Герберт',
      status: 'reading',
      createdAt: book.createdAt,
    });
    expect(updated.updatedAt > book.updatedAt).toBe(true);
    expect((await BookModel.findById(book.id).orFail()).status).toBe('reading');
  });

  it.each([
    ['read', 'reading'],
    ['reading', 'want_to_read'],
    ['want_to_read', 'read'],
  ] as const)('allows %s → %s (any transition)', async (from, to) => {
    const book = await createBook({ title: 'Дюна', author: 'Фрэнк Герберт', status: from });

    expect((await updateBookStatus(book.id, to)).status).toBe(to);
  });

  it('does not write when the status is the same: updatedAt is unchanged (BR-15)', async () => {
    const book = await createBook({ title: 'Дюна', author: 'Фрэнк Герберт', status: 'reading' });
    await pause(5);

    const result = await updateBookStatus(book.id, 'reading');

    expect(result).toEqual(book);
    const stored = await BookModel.findById(book.id).orFail();
    expect(stored.updatedAt.toISOString()).toBe(book.updatedAt);
  });

  it('throws BOOK_NOT_FOUND for a valid id that does not exist (BR-12)', async () => {
    const error: unknown = await updateBookStatus('000000000000000000000000', 'read').catch(
      (e: unknown) => e,
    );

    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ status: 404, code: 'BOOK_NOT_FOUND' });
  });

  it('keeps the book in its position in the list (FR-012)', async () => {
    const first = await createBook({ title: 'Первая', author: 'А' });
    await pause(5);
    await createBook({ title: 'Вторая', author: 'Б' });
    await pause(5);
    await createBook({ title: 'Третья', author: 'В' });

    await updateBookStatus(first.id, 'read');

    const { items } = await listBooks();
    expect(items.map((b) => b.title)).toEqual(['Третья', 'Вторая', 'Первая']);
  });

  it('keeps the change saved last when two callers update the same book (FR-016)', async () => {
    const book = await createBook({ title: 'Дюна', author: 'Фрэнк Герберт' });

    await updateBookStatus(book.id, 'reading');
    await updateBookStatus(book.id, 'read');

    expect((await BookModel.findById(book.id).orFail()).status).toBe('read');
  });
});
