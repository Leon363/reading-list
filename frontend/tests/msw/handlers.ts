import { delay, http, HttpResponse } from 'msw';
import {
  BOOK_MESSAGES,
  isBookStatus,
  type Book,
  type BookList,
  type BookStatus,
  type CreateBookRequest,
  type ErrorResponse,
  type UpdateBookStatusRequest,
} from '@reading-list/shared';

// An in-memory stand-in for the backend that follows contracts/openapi.yaml, so page tests run the
// real RTK Query code path (research R10).

type Method = 'GET' | 'POST' | 'PATCH';
type Failure = { kind: 'status'; status: number; body?: ErrorResponse } | { kind: 'network' };

interface RecordedRequest {
  method: Method;
  url: string;
  body: unknown;
}

let books: Book[] = [];
let nextId = 1;
let clock = Date.parse('2026-11-24T10:00:00.000Z');
const failures = new Map<Method, Failure[]>();
let responseDelayMs = 0;
const requests: RecordedRequest[] = [];

function newId(): string {
  const id = nextId.toString(16).padStart(24, '0');
  nextId += 1;
  return id;
}

function nextTimestamp(): string {
  clock += 60_000;
  return new Date(clock).toISOString();
}

/** Builds a valid contract `Book`; tests override only what they care about. */
export function makeBook(overrides: Partial<Book> = {}): Book {
  const timestamp = nextTimestamp();
  return {
    id: newId(),
    title: 'Мастер и Маргарита',
    author: 'Михаил Булгаков',
    status: 'want_to_read',
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}

/** Replaces the server data. Books are listed newest first, as the backend does (BR-9). */
export function seedBooks(seed: Book[]): void {
  books = [...seed];
}

export function getServerBooks(): readonly Book[] {
  return books;
}

/** The next request with this method fails with the given status (and body) or a network error. */
export function failNext(method: Method, failure: number | 'network', body?: ErrorResponse): void {
  const queue = failures.get(method) ?? [];
  queue.push(
    failure === 'network'
      ? { kind: 'network' }
      : { kind: 'status', status: failure, ...(body === undefined ? {} : { body }) },
  );
  failures.set(method, queue);
}

/** Delays every response, so tests can see pending states. */
export function setResponseDelay(ms: number): void {
  responseDelayMs = ms;
}

export function getRequests(method?: Method): readonly RecordedRequest[] {
  return method === undefined ? requests : requests.filter((r) => r.method === method);
}

export function resetServerData(): void {
  books = [];
  nextId = 1;
  clock = Date.parse('2026-11-24T10:00:00.000Z');
  failures.clear();
  responseDelayMs = 0;
  requests.length = 0;
}

function defaultErrorBody(status: number): ErrorResponse {
  if (status === 404) {
    return { code: 'BOOK_NOT_FOUND', message: BOOK_MESSAGES.BOOK_NOT_FOUND };
  }
  if (status === 400) {
    return { code: 'VALIDATION_ERROR', message: BOOK_MESSAGES.VALIDATION_SUMMARY, details: [] };
  }
  return { code: 'INTERNAL_ERROR', message: BOOK_MESSAGES.INTERNAL };
}

async function prepare(method: Method, request: Request): Promise<Response | undefined> {
  let body: unknown = undefined;
  if (method !== 'GET') {
    body = await request
      .clone()
      .json()
      .catch(() => undefined);
  }
  requests.push({ method, url: request.url, body });

  if (responseDelayMs > 0) {
    await delay(responseDelayMs);
  }

  const failure = failures.get(method)?.shift();
  if (failure === undefined) {
    return undefined;
  }
  if (failure.kind === 'network') {
    return HttpResponse.error();
  }
  return HttpResponse.json(failure.body ?? defaultErrorBody(failure.status), {
    status: failure.status,
  });
}

function sortedNewestFirst(list: Book[]): Book[] {
  return [...list].sort((a, b) =>
    a.createdAt === b.createdAt ? b.id.localeCompare(a.id) : b.createdAt.localeCompare(a.createdAt),
  );
}

export const handlers = [
  http.get('*/api/books', async ({ request }) => {
    const failed = await prepare('GET', request);
    if (failed) return failed;

    const status = new URL(request.url).searchParams.get('status');
    if (status !== null && !isBookStatus(status)) {
      return HttpResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: BOOK_MESSAGES.VALIDATION_SUMMARY,
          details: [{ field: 'status', message: BOOK_MESSAGES.STATUS_INVALID }],
        } satisfies ErrorResponse,
        { status: 400 },
      );
    }
    const items = sortedNewestFirst(books).filter((b) => status === null || b.status === status);
    return HttpResponse.json({ items } satisfies BookList);
  }),

  http.post('*/api/books', async ({ request }) => {
    const failed = await prepare('POST', request);
    if (failed) return failed;

    const input = (await request.json()) as CreateBookRequest;
    const book = makeBook({
      title: input.title.trim(),
      author: input.author.trim(),
      status: input.status ?? 'want_to_read',
    });
    books.push(book);
    return HttpResponse.json(book, {
      status: 201,
      headers: { Location: `/api/books/${book.id}` },
    });
  }),

  http.patch('*/api/books/:id', async ({ request, params }) => {
    const failed = await prepare('PATCH', request);
    if (failed) return failed;

    const { status } = (await request.json()) as UpdateBookStatusRequest;
    const index = books.findIndex((b) => b.id === params.id);
    const current = books[index];
    if (current === undefined) {
      return HttpResponse.json(defaultErrorBody(404), { status: 404 });
    }
    const updated: Book =
      current.status === status
        ? current
        : { ...current, status: status satisfies BookStatus, updatedAt: nextTimestamp() };
    books[index] = updated;
    return HttpResponse.json(updated);
  }),
];
