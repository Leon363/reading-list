import { Router } from 'express';
import { isBookStatus, type CreateBookRequest } from '@reading-list/shared';
import { createBook, listBooks } from '../services/book.service.ts';

/**
 * HTTP layer for /api/books (constitution VI): the request is already checked against the
 * contract by the OpenAPI validator; handlers only call the book service and send the response.
 * Express 5 passes rejected promises to the error handler.
 */
export function createBooksRouter(): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    // The validator already rejected unknown values; this only narrows the type.
    const { status } = req.query;
    res.status(200).json(await listBooks({ status: isBookStatus(status) ? status : undefined }));
  });

  router.post('/', async (req, res) => {
    const book = await createBook(req.body as CreateBookRequest);
    res.status(201).location(`/api/books/${book.id}`).json(book);
  });

  return router;
}
