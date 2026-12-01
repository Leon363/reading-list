import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { BOOK_STATUSES, type BookList } from '@reading-list/shared';
import { BookModel } from '../../src/models/book.model.ts';
import { createTestApp } from '../helpers/app.ts';
import { useInMemoryMongo } from '../helpers/mongo.ts';

useInMemoryMongo();

// SC-003: with up to 500 books, a filtered list is shown in under 1 second. This is the backend
// part of that budget, measured on the in-memory server.
describe('GET /api/books performance (SC-003)', () => {
  it('answers a filtered request for 500 books in under 1000 ms', async () => {
    const base = Date.parse('2026-01-01T00:00:00Z');
    await BookModel.insertMany(
      Array.from({ length: 500 }, (_, index) => ({
        title: `Книга ${String(index)}`,
        author: `Автор ${String(index)}`,
        status: BOOK_STATUSES[index % BOOK_STATUSES.length],
        createdAt: new Date(base + index * 1000),
      })),
    );
    const app = createTestApp();
    await request(app).get('/api/books').expect(200); // warm-up: first request loads the contract

    const started = performance.now();
    const response = await request(app).get('/api/books?status=reading');
    const elapsed = performance.now() - started;

    expect(response.status).toBe(200);
    expect((response.body as BookList).items).toHaveLength(167);
    expect(elapsed).toBeLessThan(1000);
  });
});
