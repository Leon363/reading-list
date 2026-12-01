import express, { type Express } from 'express';
import * as OpenApiValidator from 'express-openapi-validator';
import { OPENAPI_SPEC_PATH } from '@reading-list/shared/spec-path';
import { createBooksRouter } from './routes/books.routes.ts';
import { errorHandler, notFoundHandler } from './errors/error-handler.ts';

export interface CreateAppOptions {
  /** Check every response against the contract. On in tests (Principle III), off in production. */
  validateResponses: boolean;
  /** Test hook: extra routes registered before the 404 and error handlers. */
  extraRoutes?: (app: Express) => void;
}

/** Builds the Express app: JSON body, contract validation, routes, 404 and error handling. */
export function createApp(options: CreateAppOptions): Express {
  const app = express();

  app.use(express.json());
  app.use(
    OpenApiValidator.middleware({
      apiSpec: OPENAPI_SPEC_PATH,
      // allErrors: report every broken field at once, not only the first one (BR-6).
      validateRequests: { allowUnknownQueryParameters: false, allErrors: true },
      validateResponses: options.validateResponses,
    }),
  );

  app.use('/api/books', createBooksRouter());
  options.extraRoutes?.(app);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
