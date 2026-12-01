import '@testing-library/jest-dom/vitest';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { cleanup } from '@testing-library/react';
import { server } from './msw/server.ts';
import { resetServerData } from './msw/handlers.ts';

// Every request must hit a handler: an unexpected call is a test failure, not a silent pass.
beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetServerData();
});

afterAll(() => {
  server.close();
});
