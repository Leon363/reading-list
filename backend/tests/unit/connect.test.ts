import { describe, expect, it } from 'vitest';
import { DatabaseUnavailableError, connectDb, redactMongoUri } from '../../src/db/connect.ts';

describe('redactMongoUri', () => {
  it('keeps an address without credentials as it is', () => {
    expect(redactMongoUri('mongodb://localhost:27017/reading-list')).toBe(
      'mongodb://localhost:27017/reading-list',
    );
  });

  it('hides the password', () => {
    expect(redactMongoUri('mongodb+srv://reader:s3cret@cluster.example.net/books?appName=A')).toBe(
      'mongodb+srv://reader:***@cluster.example.net/books?appName=A',
    );
  });

  it('keeps a user name without a password', () => {
    expect(redactMongoUri('mongodb://reader@localhost/books')).toBe(
      'mongodb://reader@localhost/books',
    );
  });

  it('hides everything before "@" when the address cannot be parsed', () => {
    expect(redactMongoUri('not a url user:pass@host')).toBe('***@host');
  });
});

describe('connectDb when the database is not reachable', () => {
  it('fails fast with a clear message and without the password', async () => {
    const started = Date.now();
    // Port 1 is never a MongoDB server, so the connection is refused at once.
    const error: unknown = await connectDb('mongodb://reader:s3cret@127.0.0.1:1/books', {
      serverSelectionTimeoutMS: 300,
    }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(DatabaseUnavailableError);
    const { message } = error as DatabaseUnavailableError;
    expect(message).toContain('Не удалось подключиться к MongoDB');
    expect(message).toContain('MONGODB_URI');
    expect(message).toContain('mongodb://reader:***@127.0.0.1:1/books');
    expect(message).toContain('docker compose up -d mongo');
    expect(message).not.toContain('s3cret');
    expect(Date.now() - started).toBeLessThan(5000);
  });
});
