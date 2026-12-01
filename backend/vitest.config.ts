import { defineConfig } from 'vitest/config';

// Each test file that needs MongoDB starts its own in-memory server (research R10).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // The first run downloads the MongoDB binary for mongodb-memory-server.
    hookTimeout: 120_000,
  },
});
