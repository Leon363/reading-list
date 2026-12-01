import mongoose from 'mongoose';

/** How long the backend waits for MongoDB before it gives up. */
const DEFAULT_SERVER_SELECTION_TIMEOUT_MS = 5000;

/** The database could not be reached; the message says what to check. */
export class DatabaseUnavailableError extends Error {
  constructor(uri: string, cause: unknown) {
    super(
      `Не удалось подключиться к MongoDB по адресу из MONGODB_URI (${redactMongoUri(uri)}). ` +
        'Проверьте, что база запущена: docker compose up -d mongo.',
      { cause },
    );
    this.name = 'DatabaseUnavailableError';
  }
}

/** Hides the password in a MongoDB address, so it can be written to a log. */
export function redactMongoUri(uri: string): string {
  try {
    const url = new URL(uri);
    if (url.password !== '') {
      url.password = '***';
    }
    // URL encodes "*" in the password; show it as written.
    return url.toString().replace('%2A%2A%2A', '***');
  } catch {
    const at = uri.lastIndexOf('@');
    return at === -1 ? uri : `***${uri.slice(at)}`;
  }
}

export interface ConnectDbOptions {
  serverSelectionTimeoutMS?: number;
}

/**
 * Connects Mongoose to MongoDB (research R9, constitution V).
 * - sanitizeFilter: query operators such as `$ne` inside filter values are neutralized, a second
 *   guard against NoSQL injection after request validation.
 * - strictQuery: filter fields that are not in the schema are ignored.
 * When the database cannot be reached in time, it fails with DatabaseUnavailableError.
 */
export async function connectDb(uri: string, options: ConnectDbOptions = {}): Promise<void> {
  mongoose.set('sanitizeFilter', true);
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS:
        options.serverSelectionTimeoutMS ?? DEFAULT_SERVER_SELECTION_TIMEOUT_MS,
    });
  } catch (cause: unknown) {
    throw new DatabaseUnavailableError(uri, cause);
  }
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}
