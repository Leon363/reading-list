import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { BOOK_MESSAGES } from '@reading-list/shared';
import { createTestApp } from '../helpers/app.ts';

const ERROR_CODES = ['VALIDATION_ERROR', 'BOOK_NOT_FOUND', 'ROUTE_NOT_FOUND', 'INTERNAL_ERROR'];

/** Checks the contract `ErrorResponse` shape: { code, message, details? } and nothing else. */
function expectErrorResponse(body: unknown): void {
  expect(typeof body).toBe('object');
  const record = body as Record<string, unknown>;
  expect(ERROR_CODES).toContain(record.code);
  expect(typeof record.message).toBe('string');
  for (const key of Object.keys(record)) {
    expect(['code', 'message', 'details']).toContain(key);
  }
}

describe('error responses', () => {
  it('answers an unknown API path with 404 ROUTE_NOT_FOUND', async () => {
    const response = await request(createTestApp()).get('/api/unknown');

    expect(response.status).toBe(404);
    expectErrorResponse(response.body);
    expect(response.body).toEqual({
      code: 'ROUTE_NOT_FOUND',
      message: BOOK_MESSAGES.ROUTE_NOT_FOUND,
    });
  });

  it('answers an unknown path outside the API with 404 ROUTE_NOT_FOUND', async () => {
    const response = await request(createTestApp()).get('/no-such-page');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      code: 'ROUTE_NOT_FOUND',
      message: BOOK_MESSAGES.ROUTE_NOT_FOUND,
    });
  });

  it('answers malformed JSON with 400 VALIDATION_ERROR', async () => {
    const response = await request(createTestApp())
      .post('/api/books')
      .set('Content-Type', 'application/json')
      .send('{"title": "Дюна",');

    expect(response.status).toBe(400);
    expectErrorResponse(response.body);
    expect(response.body).toEqual({
      code: 'VALIDATION_ERROR',
      message: BOOK_MESSAGES.INVALID_JSON,
    });
  });

  it('answers an unexpected error with 500 and no internal details', async () => {
    const app = createTestApp({
      extraRoutes: (testApp) => {
        testApp.get('/test-only/boom', () => {
          throw new Error('secret internal failure at db.ts:42');
        });
      },
    });

    const response = await request(app).get('/test-only/boom');

    expect(response.status).toBe(500);
    expectErrorResponse(response.body);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR', message: BOOK_MESSAGES.INTERNAL });
    expect(response.text).not.toContain('secret');
    expect(response.text).not.toContain('db.ts');
  });
});
