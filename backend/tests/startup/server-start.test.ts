import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Starts the real server entry point (as `npm run dev` does) with a database that is not there.
const serverEntry = fileURLToPath(new URL('../../src/server.ts', import.meta.url));

describe('backend start without a reachable database', () => {
  it('prints a clear message without a stack trace or password and exits with code 1', () => {
    const result = spawnSync(process.execPath, [serverEntry], {
      env: {
        ...process.env,
        MONGODB_URI: 'mongodb://reader:s3cret@127.0.0.1:1/books',
        PORT: '3999',
      },
      encoding: 'utf8',
      timeout: 30_000,
    });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Не удалось подключиться к MongoDB');
    expect(result.stderr).toContain('docker compose up -d mongo');
    expect(result.stderr).not.toContain('s3cret');
    expect(result.stderr).not.toMatch(/^\s+at /m); // no stack trace
    expect(result.stdout).not.toContain('Backend listening');
  }, 40_000);
});
