// Backend-only entry (@reading-list/shared/spec-path). It uses Node APIs, so it is kept out of the
// main entry that the frontend bundles (research R14).
import { fileURLToPath } from 'node:url';

/** Absolute path of the living OpenAPI contract used by the request/response validator. */
export const OPENAPI_SPEC_PATH = fileURLToPath(new URL('../openapi.yaml', import.meta.url));
