import { describe, expect, it } from 'vitest';
import request from 'supertest';
import type { BookList } from '@reading-list/shared';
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
