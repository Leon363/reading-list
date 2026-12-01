import type { Express } from 'express';
import { createApp, type CreateAppOptions } from '../../src/app.ts';

/** The app as tests use it: responses are checked against the OpenAPI contract (Principle III). */
export function createTestApp(options: Partial<CreateAppOptions> = {}): Express {
  return createApp({ validateResponses: true, ...options });
}
