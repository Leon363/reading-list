import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { loadEnv } from './config/env.ts';
import { DatabaseUnavailableError, connectDb } from './db/connect.ts';
import { createApp } from './app.ts';

// The .env file lives in the repository root (see .env.example).
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

const env = loadEnv();

try {
  await connectDb(env.mongodbUri);
} catch (error: unknown) {
  if (!(error instanceof DatabaseUnavailableError)) throw error;
  // A clear message instead of a stack trace: the fix is to start the database.
  console.error(error.message);
  process.exit(1);
}

createApp({ validateResponses: false }).listen(env.port, () => {
  console.log(`Backend listening on http://localhost:${String(env.port)}`);
});
