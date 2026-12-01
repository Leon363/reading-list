import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { BOOK_MESSAGES, type BookList } from '@reading-list/shared';
import { createTestApp } from '../helpers/app.ts';
import { useInMemoryMongo } from '../helpers/mongo.ts';

useInMemoryMongo();

// GET /api/books per contracts/openapi.yaml; responses are validated against the contract.

describe('GET /api/books (no filter)', () => {
  it('returns an empty list', async () => {
    const response = await request(createTestApp()).get('/api/books');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ items: [] });
  });

  it('returns all books, newest first', async () => {
    const app = createTestApp();
    for (const title of ['Первая', 'Вторая', 'Третья']) {
      await request(app).post('/api/books').send({ title, author: 'Автор' }).expect(201);
    }

    const response = await request(app).get('/api/books');

    expect(response.status).toBe(200);
    const { items } = response.body as BookList;
    expect(items.map((b) => b.title)).toEqual(['Третья', 'Вторая', 'Первая']);
  });
});

describe('GET /api/books?status= (filter)', () => {
  async function seed(app: ReturnType<typeof createTestApp>) {
    const rows = [
      { title: 'Читаю 1', status: 'reading' },
      { title: 'Хочу 1', status: 'want_to_read' },
      { title: 'Читаю 2', status: 'reading' },
    ];
    for (const row of rows) {
      await request(app)
        .post('/api/books')
        .send({ ...row, author: 'Автор' })
        .expect(201);
    }
  }

  it('returns only books with the given status, newest first', async () => {
    const app = createTestApp();
    await seed(app);

    const response = await request(app).get('/api/books?status=reading');

    expect(response.status).toBe(200);
    const { items } = response.body as BookList;
    expect(items.map((b) => b.title)).toEqual(['Читаю 2', 'Читаю 1']);
  });

  it('returns 200 with an empty list when nothing matches', async () => {
    const app = createTestApp();
    await seed(app);

    const response = await request(app).get('/api/books?status=read');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ items: [] });
  });

  it('rejects an unknown status with 400 and a status detail', async () => {
    const response = await request(createTestApp()).get('/api/books?status=unknown');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'VALIDATION_ERROR',
      message: BOOK_MESSAGES.VALIDATION_SUMMARY,
      details: [{ field: 'status', message: BOOK_MESSAGES.STATUS_INVALID }],
    });
  });

  it('rejects an unknown query parameter with 400', async () => {
    const response = await request(createTestApp()).get('/api/books?page=2');

    expect(response.status).toBe(400);
    expect((response.body as { code: string }).code).toBe('VALIDATION_ERROR');
  });

  it('does not let a query operator reach the database', async () => {
    const app = createTestApp();
    await seed(app);

    const response = await request(app).get('/api/books?status[$ne]=reading');

    expect(response.status).toBe(400);
  });
});
