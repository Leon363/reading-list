import { describe, expect, it } from 'vitest';
import { toBookDto } from '../../src/services/book-dto.ts';
import { BookModel } from '../../src/models/book.model.ts';

describe('toBookDto', () => {
  it('returns exactly the contract Book fields with a string id and ISO dates', () => {
    const createdAt = new Date('2026-11-24T10:15:00.000Z');
    const updatedAt = new Date('2026-11-25T08:00:00.000Z');
    // A document built in memory; toBookDto does not need a database.
    const doc = new BookModel({
      title: 'Мастер и Маргарита',
      author: 'Михаил Булгаков',
      status: 'reading',
      createdAt,
      updatedAt,
    });

    const dto = toBookDto(doc);

    expect(Object.keys(dto).sort()).toEqual(
      ['author', 'createdAt', 'id', 'status', 'title', 'updatedAt'].sort(),
    );
    expect(dto).toEqual({
      id: doc._id.toHexString(),
      title: 'Мастер и Маргарита',
      author: 'Михаил Булгаков',
      status: 'reading',
      createdAt: '2026-11-24T10:15:00.000Z',
      updatedAt: '2026-11-25T08:00:00.000Z',
    });
    expect(dto.id).toMatch(/^[0-9a-f]{24}$/);
  });
});
