import express, { type Express } from 'express';
import { useApi, useErrorHandling } from '../../src/app.ts';

export interface TestAppOptions {
  /** Extra routes for tests only, registered before the 404 and error handlers. */
  extraRoutes?: (app: Express) => void;
}

/**
 * The app as tests use it: the same steps as `createApp`, with every response checked against
 * the OpenAPI contract (Principle III). Test-only routes are added here, not in production code.
 */
export function createTestApp(options: TestAppOptions = {}): Express {
  const app = express();
  useApi(app, { validateResponses: true });
  options.extraRoutes?.(app);
  useErrorHandling(app);
  return app;
}
