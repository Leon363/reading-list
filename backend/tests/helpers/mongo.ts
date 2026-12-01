import { afterAll, afterEach, beforeAll } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDb, disconnectDb } from '../../src/db/connect.ts';
import { BookModel } from '../../src/models/book.model.ts';

/**
 * Starts an isolated in-memory MongoDB for the current test file (constitution: testing database).
 * Data is removed through the Mongoose model after each test, never through the native driver.
 */
export function useInMemoryMongo(): void {
  let server: MongoMemoryServer | undefined;

  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    await connectDb(server.getUri());
  });

  afterEach(async () => {
    await BookModel.deleteMany({});
  });

  afterAll(async () => {
    await disconnectDb();
    await server?.stop();
  });
}
