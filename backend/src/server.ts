import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { loadEnv } from './config/env.ts';
import { connectDb } from './db/connect.ts';
import { createApp } from './app.ts';

// The .env file lives in the repository root (see .env.example).
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

const env = loadEnv();
await connectDb(env.mongodbUri);

createApp({ validateResponses: false }).listen(env.port, () => {
  console.log(`Backend listening on http://localhost:${String(env.port)}`);
});
