import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { BOOK_MESSAGES, type Book } from '@reading-list/shared';
import { createTestApp } from '../helpers/app.ts';
import { useInMemoryMongo } from '../helpers/mongo.ts';

useInMemoryMongo();

// PATCH /api/books/{id} per contracts/openapi.yaml; responses are validated against the contract.

async function createOne(app: ReturnType<typeof createTestApp>, status = 'want_to_read') {
  const response = await request(app)
    .post('/api/books')
    .send({ title: 'Дюна', author: 'Фрэнк Герберт', status })
    .expect(201);
  return response.body as Book;
}

describe('PATCH /api/books/{id}', () => {
  it('changes the status: 200 with the updated book', async () => {
    const app = createTestApp();
    const book = await createOne(app);

    const response = await request(app).patch(`/api/books/${book.id}`).send({ status: 'reading' });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: book.id,
      title: 'Дюна',
      author: 'Фрэнк Герберт',
      status: 'reading',
      createdAt: book.createdAt,
    });
  });

  it('answers 200 with an unchanged updatedAt for the same status', async () => {
    const app = createTestApp();
    const book = await createOne(app, 'reading');

    const response = await request(app).patch(`/api/books/${book.id}`).send({ status: 'reading' });

    expect(response.status).toBe(200);
    expect((response.body as Book).updatedAt).toBe(book.updatedAt);
  });

  it('answers 404 BOOK_NOT_FOUND for an id that does not exist', async () => {
    const response = await request(createTestApp())
      .patch('/api/books/000000000000000000000000')
      .send({ status: 'read' });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      code: 'BOOK_NOT_FOUND',
      message: BOOK_MESSAGES.BOOK_NOT_FOUND,
    });
  });

  it.each(['not-an-id', '6743A1F2C9E77B0012A4D5E1'])(
    'answers 400 with an id detail for the id %s',
    async (id) => {
      const response = await request(createTestApp())
        .patch(`/api/books/${id}`)
        .send({ status: 'read' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        code: 'VALIDATION_ERROR',
        message: BOOK_MESSAGES.VALIDATION_SUMMARY,
        details: [{ field: 'id', message: BOOK_MESSAGES.INVALID_ID }],
      });
    },
  );

  it.each([
    ['missing', {}],
    ['unknown', { status: 'done' }],
  ])('answers 400 with a status detail for a %s status', async (_name, body) => {
    const app = createTestApp();
    const book = await createOne(app);

    const response = await request(app).patch(`/api/books/${book.id}`).send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'VALIDATION_ERROR',
      message: BOOK_MESSAGES.VALIDATION_SUMMARY,
      details: [{ field: 'status', message: BOOK_MESSAGES.STATUS_INVALID }],
    });
  });

  it('does not change the title: an extra field is rejected and nothing changes', async () => {
    const app = createTestApp();
    const book = await createOne(app);

    const response = await request(app)
      .patch(`/api/books/${book.id}`)
      .send({ status: 'read', title: 'Другое название' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'VALIDATION_ERROR',
      message: BOOK_MESSAGES.VALIDATION_SUMMARY,
      details: [{ field: 'title', message: BOOK_MESSAGES.UNKNOWN_FIELD }],
    });
    const list = await request(app).get('/api/books').expect(200);
    expect((list.body as { items: Book[] }).items[0]).toMatchObject({
      title: 'Дюна',
      status: 'want_to_read',
    });
  });
});
