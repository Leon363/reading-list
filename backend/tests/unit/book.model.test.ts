import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { BookModel } from '../../src/models/book.model.ts';
import { useInMemoryMongo } from '../helpers/mongo.ts';

useInMemoryMongo();

function validationPaths(error: unknown): string[] {
  expect(error).toBeInstanceOf(mongoose.Error.ValidationError);
  return Object.keys((error as mongoose.Error.ValidationError).errors);
}

describe('BookModel (data-model.md, Entity: Book)', () => {
  it('saves a valid book with the default status and timestamps', async () => {
    const book = await BookModel.create({ title: 'Дюна', author: 'Фрэнк Герберт' });

    expect(book.status).toBe('want_to_read');
    expect(book.createdAt).toBeInstanceOf(Date);
    expect(book.updatedAt).toBeInstanceOf(Date);
  });

  it('trims title and author before saving', async () => {
    const book = await BookModel.create({ title: '  Дюна ', author: ' Фрэнк Герберт  ' });

    expect(book.title).toBe('Дюна');
    expect(book.author).toBe('Фрэнк Герберт');
  });

  it('rejects unknown fields instead of dropping them (strict: throw)', async () => {
    await expect(
      BookModel.create({ title: 'Дюна', author: 'Фрэнк Герберт', rating: 5 }),
    ).rejects.toThrow(/rating/);
  });

  it('rejects a status outside the enum', async () => {
    const error: unknown = await BookModel.create({
      title: 'Дюна',
      author: 'Фрэнк Герберт',
      status: 'done',
    }).catch((e: unknown) => e);

    expect(validationPaths(error)).toEqual(['status']);
  });

  it('rejects a title that is empty after trimming', async () => {
    const error: unknown = await BookModel.create({ title: '   ', author: 'Фрэнк Герберт' }).catch(
      (e: unknown) => e,
    );

    expect(validationPaths(error)).toEqual(['title']);
  });

  it('accepts 200 characters of title and 100 of author, rejects 201 and 101', async () => {
    await expect(
      BookModel.create({ title: 'т'.repeat(200), author: 'а'.repeat(100) }),
    ).resolves.toBeDefined();

    const error: unknown = await BookModel.create({
      title: 'т'.repeat(201),
      author: 'а'.repeat(101),
    }).catch((e: unknown) => e);

    expect(validationPaths(error).sort()).toEqual(['author', 'title']);
  });

  it('serializes _id as id and has no _id or __v', async () => {
    const book = await BookModel.create({ title: 'Дюна', author: 'Фрэнк Герберт' });
    const json = book.toJSON() as Record<string, unknown>;

    expect(json.id).toMatch(/^[0-9a-f]{24}$/);
    expect(json).not.toHaveProperty('_id');
    expect(json).not.toHaveProperty('__v');
  });

  it('neutralizes query operators in filters (sanitizeFilter, constitution V)', async () => {
    await BookModel.create({ title: 'Дюна', author: 'Фрэнк Герберт' });

    const injected = { _id: { $ne: null } } as unknown as Record<string, unknown>;
    const outcome: unknown = await BookModel.find(injected)
      .exec()
      .catch((e: unknown) => e);

    if (Array.isArray(outcome)) {
      expect(outcome).toHaveLength(0);
    } else {
      expect(outcome).toBeInstanceOf(mongoose.Error.CastError);
    }
  });
});
