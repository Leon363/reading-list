import { Router } from 'express';

/**
 * HTTP layer for /api/books (constitution VI): parse the validated request, call the book
 * service, send the response. No business logic and no model access here.
 * The endpoints are added by the user stories.
 */
export function createBooksRouter(): Router {
  const router = Router();
  return router;
}
