export interface Env {
  mongodbUri: string;
  port: number;
}

const DEFAULT_PORT = 3000;

/**
 * Reads the settings the backend needs from environment variables (constitution V: connection
 * settings come from the environment). Fails fast with the name of the variable that is wrong.
 */
export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const mongodbUri = source.MONGODB_URI?.trim() ?? '';
  if (mongodbUri === '') {
    throw new Error('Environment variable MONGODB_URI is required (see .env.example).');
  }

  const rawPort = source.PORT?.trim() ?? '';
  const port = rawPort === '' ? DEFAULT_PORT : Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error(`Environment variable PORT must be a port number, got "${rawPort}".`);
  }

  return { mongodbUri, port };
}
