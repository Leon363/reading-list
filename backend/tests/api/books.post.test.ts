import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { BOOK_MESSAGES } from '@reading-list/shared';
import { BookModel } from '../../src/models/book.model.ts';
import { createTestApp } from '../helpers/app.ts';
import { useInMemoryMongo } from '../helpers/mongo.ts';

useInMemoryMongo();

// POST /api/books per contracts/openapi.yaml. createTestApp() validates every response against the
// contract, so a response that breaks the contract fails the test with a 500.

async function postBook(body: unknown) {
  return request(createTestApp())
    .post('/api/books')
    .send(body as object);
}

describe('POST /api/books', () => {
  it('creates a book: 201, Location, trimmed title and default status', async () => {
    const response = await postBook({ title: '  Мастер и Маргарита ', author: 'Михаил Булгаков' });

    expect(response.status).toBe(201);
    const body = response.body as Record<string, unknown>;
    expect(body).toMatchObject({
      title: 'Мастер и Маргарита',
      author: 'Михаил Булгаков',
      status: 'want_to_read',
    });
    expect(response.headers.location).toBe(`/api/books/${String(body.id)}`);
    expect(await BookModel.countDocuments()).toBe(1);
  });

  it('keeps a given status', async () => {
    const response = await postBook({ title: 'Дюна', author: 'Фрэнк Герберт', status: 'reading' });

    expect(response.status).toBe(201);
    expect((response.body as { status: string }).status).toBe('reading');
  });

  it.each([
    [
      'empty title and author',
      { title: '   ', author: '' },
      [
        { field: 'title', message: BOOK_MESSAGES.TITLE_REQUIRED },
        { field: 'author', message: BOOK_MESSAGES.AUTHOR_REQUIRED },
      ],
    ],
    [
      'a 201-character title',
      { title: 'т'.repeat(201), author: 'Фрэнк Герберт' },
      [{ field: 'title', message: BOOK_MESSAGES.TITLE_TOO_LONG }],
    ],
    [
      'a 1001-character title (contract maxLength)',
      { title: 'т'.repeat(1001), author: 'Фрэнк Герберт' },
      [{ field: 'title', message: BOOK_MESSAGES.TITLE_TOO_LONG }],
    ],
    [
      'an unknown status',
      { title: 'Дюна', author: 'Фрэнк Герберт', status: 'done' },
      [{ field: 'status', message: BOOK_MESSAGES.STATUS_INVALID }],
    ],
    [
      'an extra field $where',
      { title: 'Дюна', author: 'Фрэнк Герберт', $where: '1' },
      [{ field: '$where', message: BOOK_MESSAGES.UNKNOWN_FIELD }],
    ],
    [
      'a title that is not text',
      { title: 123, author: 'Фрэнк Герберт' },
      [{ field: 'title', message: BOOK_MESSAGES.TITLE_NOT_TEXT }],
    ],
  ])('rejects %s with 400 VALIDATION_ERROR and saves nothing', async (_name, body, details) => {
    const response = await postBook(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'VALIDATION_ERROR',
      message: BOOK_MESSAGES.VALIDATION_SUMMARY,
      details,
    });
    expect(await BookModel.countDocuments()).toBe(0);
  });

  it('rejects a missing body with 400 VALIDATION_ERROR and saves nothing', async () => {
    const response = await request(createTestApp()).post('/api/books');

    expect(response.status).toBe(400);
    expect((response.body as { code: string }).code).toBe('VALIDATION_ERROR');
    expect(await BookModel.countDocuments()).toBe(0);
  });
});
