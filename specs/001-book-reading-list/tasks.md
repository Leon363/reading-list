---

description: "Task list for 001-book-reading-list"
---

# Tasks: Book Reading List

**Input**: Design documents from `/specs/001-book-reading-list/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/openapi.yaml, quickstart.md

**Tests**: REQUIRED. Constitution Principle I (Test-First, NON-NEGOTIABLE): every behavior starts
with a test that is run and seen failing for the right reason, then the minimum code to pass it,
then refactor. Every business rule (BR-1…BR-13 in data-model.md, plus the rules added below) has a
test for the expected case and for each error/edge case. Three levels: unit (business logic), API
(every endpoint and error response, responses checked against the contract), component (frontend
behavior users depend on).

**Organization**: tasks are grouped by user story from spec.md: US1 add a book (P1), US2 view and
filter the list (P2), US3 change a book's status (P3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on unfinished tasks)
- **[Story]**: user story the task belongs to (US1, US2, US3)
- Paths are relative to the repository root: `packages/shared/…`, `backend/…`, `frontend/…`

## Shared conventions used by the tasks

- **Workspace package names**: `@reading-list/shared`, `@reading-list/backend`, `@reading-list/frontend`.
- **Backend runtime**: Node.js 22.18+ runs `.ts` files directly (built-in type stripping), so no
  `tsx`/`ts-node` dependency is added (Principle IV). Backend `tsconfig.json` therefore sets
  `erasableSyntaxOnly`, `verbatimModuleSyntax`, `allowImportingTsExtensions` and `noEmit`, and
  relative imports use the `.ts` extension.
- **Error format**: every error body is `ErrorResponse` from the contract
  (`{ code, message, details? }`). Field messages (Russian) are defined once in
  `packages/shared/src/book-messages.ts` (T010) and used by the backend rules, the validator error
  mapping and the frontend form rules, so the three cannot drift apart (Principle II, single
  source):
  - `TITLE_REQUIRED` «Укажите название книги.» · `TITLE_TOO_LONG` «Название не может быть длиннее 200 символов.»
  - `AUTHOR_REQUIRED` «Укажите автора книги.» · `AUTHOR_TOO_LONG` «Имя автора не может быть длиннее 100 символов.»
  - `STATUS_INVALID` «Выберите статус: «Хочу прочитать», «Читаю» или «Прочитано».»
  - `TITLE_NOT_TEXT` «Название должно быть текстом.» · `AUTHOR_NOT_TEXT` «Имя автора должно быть текстом.»
  - `UNKNOWN_FIELD` «Неизвестное поле.» · `INVALID_ID` «Неверный идентификатор книги.»
  - `VALIDATION_SUMMARY` «Проверьте введённые данные.» · `INVALID_JSON` «Тело запроса должно быть корректным JSON.»
  - `BOOK_NOT_FOUND` «Книга не найдена.» · `ROUTE_NOT_FOUND` «Ресурс не найден.» · `INTERNAL` «Что-то пошло не так. Попробуйте ещё раз.»

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: repository, workspaces, tooling and quality gates from plan.md and research R1, R2, R11, R12

- [X] T001 Make sure work happens on the feature branch `001-book-reading-list` (`git switch 001-book-reading-list`, or `git switch -c 001-book-reading-list` if it does not exist yet; constitution: no direct commits to main) and create `.specify/feature.json` with `{ "feature_directory": "specs/001-book-reading-list" }` so the Spec Kit scripts resolve the feature
- [X] T002 Replace `.gitignore` with `/.idea/`, `node_modules/`, `dist/`, `coverage/`, `.env`, `!.env.example` (the plan keeps `.env` in the repository root and npm workspaces install into the root `node_modules/`; constitution V: secrets never committed)
- [X] T003 Create root `package.json`: `"private": true`, `"type": "module"`, `"workspaces": ["packages/shared", "backend", "frontend"]`, `"engines": { "node": ">=22.18" }`; scripts `dev` (`node scripts/dev.mjs`), `test` (`npm run test --workspaces --if-present`), `typecheck` (`npm run typecheck --workspaces --if-present`), `lint` (`eslint .`), `format` (`prettier --write .`), `generate` (`npm run generate -w @reading-list/shared`), `prepare` (`husky`); dev dependencies `typescript@5`, `eslint@9`, `typescript-eslint`, `eslint-plugin-import-x`, `eslint-plugin-react-hooks`, `globals`, `prettier@3`, `husky@9`, `@commitlint/cli`, `@commitlint/config-conventional`; add `.nvmrc` with `22` (research R2)
- [X] T004 [P] Create `tsconfig.base.json` in the root: `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `target`/`lib` ES2023, `module`/`moduleResolution` `NodeNext` (packages override as needed), `skipLibCheck: true`
- [X] T005 [P] Create `.env.example` in the root with placeholders `MONGODB_URI=mongodb://localhost:27017/reading-list` and `PORT=3000`, and `docker-compose.yml` with service `mongo` (`mongo:8`, port `27017:27017`, named volume `mongo-data`) for local development only (research R11)
- [X] T006 [P] Create `.prettierrc.json` (`singleQuote: true`, `semi: true`, `printWidth: 100`, `trailingComma: "all"`) and `.prettierignore` (`node_modules`, `dist`, `coverage`, `packages/shared/src/api-types.ts`)
- [X] T007 Create `eslint.config.js` (flat config) in the root (research R12): typescript-eslint `strictTypeChecked` with `languageOptions.parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname }` and `tseslint.configs.disableTypeChecked` for `**/*.{js,mjs}`; `@typescript-eslint/no-explicit-any: error`; `import-x/no-default-export: error` with an override that allows default exports only in `**/vite.config.ts`, `**/vitest.config.ts`, `eslint.config.js`, `commitlint.config.js`; `react-hooks` recommended for `frontend/**`; `no-restricted-syntax` banning `JSXAttribute[name.name='dangerouslySetInnerHTML']` (escaping user text, constitution V), class declarations in `frontend/**` (functional components only, VI), `MemberExpression[object.property.name='connection'][property.name='db']` and `CallExpression[callee.property.name='collection']` in `backend/**` (Mongoose models only, V); `no-restricted-imports` banning package `mongodb` everywhere and `**/models/**` inside `backend/src/routes/**` (routes never import models, VI); ignore `packages/shared/src/api-types.ts`, `dist`, `coverage`
- [X] T008 [P] Create `commitlint.config.js` (`extends: ['@commitlint/config-conventional']`) and `.husky/commit-msg` running `npx --no -- commitlint --edit "$1"`
- [X] T009 [P] Create `.github/workflows/ci.yml`: on `push` and `pull_request`, Node from `.nvmrc`, `npm ci`, `npm run generate`, `npm run typecheck`, `npm run lint`, `npm test`; for pull requests also `npx commitlint --from ${{ github.event.pull_request.base.sha }} --to ${{ github.event.pull_request.head.sha }}` (constitution: commit linter in hook and in CI)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: contract package, error handling, database access, test infrastructure, frontend
store and router. No user story work starts before this phase is complete.

### Shared contract package

- [X] T010 Create `packages/shared/` (research R3): `package.json` (`"name": "@reading-list/shared"`, `"type": "module"`, `"exports": { ".": "./src/index.ts", "./spec-path": "./src/spec-path.ts" }`, script `generate` = `openapi-typescript openapi.yaml -o src/api-types.ts`, script `typecheck` = `tsc --noEmit`, dev dependency `openapi-typescript@7`), `tsconfig.json` extending `../../tsconfig.base.json`; copy `specs/001-book-reading-list/contracts/openapi.yaml` to `packages/shared/openapi.yaml`; create `src/book-messages.ts` with `BOOK_MESSAGES` (the texts listed in "Shared conventions"), `TITLE_MAX_LENGTH = 200` and `AUTHOR_MAX_LENGTH = 100` (data-model.md `Book.title`, `Book.author`)
- [X] T011 Add `ROUTE_NOT_FOUND` to the `ErrorResponse.code` enum in `packages/shared/openapi.yaml` and in `specs/001-book-reading-list/contracts/openapi.yaml` (used only for paths that are not in the contract; contract first, Principle III), then run `npm run generate` to create `packages/shared/src/api-types.ts`
- [X] T012 Create `packages/shared/src/index.ts`: re-export the generated types as named aliases (`Book`, `BookList`, `BookStatus`, `CreateBookRequest`, `UpdateBookStatusRequest`, `ErrorResponse`, `ErrorDetail` from `components['schemas']`), export `BOOK_STATUSES = ['want_to_read', 'reading', 'read'] as const satisfies readonly BookStatus[]` with a compile-time check that the tuple covers every `BookStatus` member (`Exclude<BookStatus, (typeof BOOK_STATUSES)[number]>` must be `never`), and export everything from `book-messages.ts` (data-model.md `Book.status`); create `packages/shared/src/spec-path.ts` exporting `OPENAPI_SPEC_PATH` (absolute path of `openapi.yaml` built with `fileURLToPath(new URL('../openapi.yaml', import.meta.url))`), reachable only as `@reading-list/shared/spec-path` so Node-only code never enters the frontend bundle (research R14)

### Backend foundation

- [X] T013 Create `backend/package.json` (`"name": "@reading-list/backend"`, `"type": "module"`; dependencies `express@5`, `mongoose@8`, `express-openapi-validator@5`, `dotenv`, `@reading-list/shared`; dev dependencies `@types/express`, `vitest@4`, `supertest`, `@types/supertest`, `mongodb-memory-server`; scripts `dev` = `node --watch src/server.ts`, `start` = `node src/server.ts`, `test` = `vitest run`, `typecheck` = `tsc --noEmit`), `backend/tsconfig.json` (extends the base, adds `erasableSyntaxOnly`, `verbatimModuleSyntax`, `allowImportingTsExtensions`, `noEmit`, includes `src` and `tests`) and `backend/vitest.config.ts` (`environment: 'node'`, `include: ['tests/**/*.test.ts']`; each test file starts its own in-memory server)
- [X] T014 [P] Create `backend/tests/helpers/mongo.ts`: `useInMemoryMongo()` registers `beforeAll` (start `MongoMemoryServer`, `connectDb(uri)`), `afterEach` (delete all documents through `BookModel.deleteMany({})`, never through the native driver), `afterAll` (disconnect, stop server); and `backend/tests/helpers/app.ts`: `createTestApp()` = `createApp({ validateResponses: true })` (research R10)
- [X] T015 [P] Write failing unit test `backend/tests/unit/env.test.ts` for `loadEnv(source)`: returns `{ mongodbUri, port }`; `PORT` defaults to `3000`; missing or empty `MONGODB_URI` throws an error that names the variable; non-numeric `PORT` throws
- [X] T016 Implement `backend/src/config/env.ts`: `loadEnv(source: Record<string, string | undefined> = process.env)`; `server.ts` calls `dotenv.config({ path: <repo root>/.env })` before it (constitution V: connection settings from environment); make T015 pass
- [X] T017 Implement `backend/src/db/connect.ts` after T018 is written and failing: `connectDb(uri)` sets `mongoose.set('sanitizeFilter', true)` and `mongoose.set('strictQuery', true)` before `mongoose.connect(uri)`; `disconnectDb()` (research R9, constitution V)
- [X] T018 [P] Write failing unit test `backend/tests/unit/book.model.test.ts` (uses `useInMemoryMongo`): a valid document saves with `status` `want_to_read` by default and gets `createdAt`/`updatedAt`; an unknown field throws (strict `'throw'`); a status outside the enum, an empty title after trimming, a 201-character title and a 101-character author fail validation; `toJSON()` has `id` (24 hex) and no `_id` and no `__v`; with one saved book, `BookModel.find({ _id: { $ne: null } } as unknown as Record<string, unknown>)` does **not** return that book: the query either resolves to an empty array or rejects with a Mongoose `CastError`, and the test accepts both outcomes; this proves `sanitizeFilter` from `connectDb` (T017) neutralizes query operators (constitution V)
- [X] T019 Implement `backend/src/models/book.model.ts` with `BookModel` per data-model.md: `Book.title` and `Book.author` (`type: String`, `required`, `trim: true`, `maxlength` from `TITLE_MAX_LENGTH`/`AUTHOR_MAX_LENGTH`), `Book.status` (`enum: BOOK_STATUSES`, `default: 'want_to_read'`, `required`), `Book.createdAt` and `Book.updatedAt` (`timestamps: true`), `Book._id` exposed as `id`; schema options `strict: 'throw'`, `versionKey: false`, `toJSON` maps `_id` → `id`; no custom indexes (research R8); make T018 pass
- [X] T020 [P] Write failing unit test `backend/tests/unit/book-dto.test.ts` for `toBookDto(doc)`: returns exactly `{ id, title, author, status, createdAt, updatedAt }` with `id` as a 24-hex string and both dates as ISO 8601 strings (the response validator checks plain JSON values, so Date objects must not reach `res.json`)
- [X] T021 Implement `backend/src/services/book-dto.ts`: `toBookDto(doc): Book` (type `Book` from `@reading-list/shared`; data-model.md `Book._id`, `Book.createdAt`, `Book.updatedAt`); make T020 pass
- [X] T022 [P] Write failing unit test `backend/tests/unit/validator-error-map.test.ts` for `mapValidatorErrors(errors)` (new rule BR-14: a request that breaks the contract is reported per field in Russian): `/body/title` with `required` or `pattern` (only spaces) → `{ field: 'title', message: TITLE_REQUIRED }`; `/body/title` with `type` (for example `123`, `null`, an array) → `TITLE_NOT_TEXT`; `/body/title` with `maxLength` → `TITLE_TOO_LONG`; the same three cases for `author` (`AUTHOR_REQUIRED`, `AUTHOR_NOT_TEXT`, `AUTHOR_TOO_LONG`); `/body/status` or `/query/status` with `enum` → `{ field: 'status', message: STATUS_INVALID }`; `additionalProperties` with property `$where` → `{ field: '$where', message: UNKNOWN_FIELD }`; `/params/id` with `pattern` → `{ field: 'id', message: INVALID_ID }`; two errors on the same field produce one detail; an unknown path keeps its last segment as `field` and the validator text as `message`
- [X] T023 Implement `backend/src/errors/validator-error-map.ts` (pure function, no Express imports) and `backend/src/errors/app-error.ts` (`AppError` with `status`, `code` from `ErrorResponse['code']`, `message`, optional `details`; factories `validationError(details)`, `bookNotFound()`); make T022 pass
- [X] T024 Write failing API test `backend/tests/api/errors.test.ts` (Supertest against `createTestApp()`): unknown path `/api/unknown` → 404 `{ code: 'ROUTE_NOT_FOUND' }`; malformed JSON body on `POST /api/books` → 400 `VALIDATION_ERROR` with message `INVALID_JSON`; an error thrown inside a route → 500 `{ code: 'INTERNAL_ERROR', message: INTERNAL }` with no stack trace or internal text in the body; every error body matches `ErrorResponse`
- [X] T025 Implement `backend/src/errors/error-handler.ts`: `AppError` → its status and body; express-openapi-validator errors with status 400 → `VALIDATION_ERROR`, message `VALIDATION_SUMMARY`, `details` from `mapValidatorErrors`; `SyntaxError` from the JSON parser → 400 `INVALID_JSON`; validator 404/405 for undocumented paths → 404 `ROUTE_NOT_FOUND`; anything else → log with `console.error` and 500 `INTERNAL_ERROR`
- [X] T026 Implement `backend/src/app.ts`: `createApp({ validateResponses })` with `express.json()`, `OpenApiValidator.middleware({ apiSpec: OPENAPI_SPEC_PATH, validateRequests: { allowUnknownQueryParameters: false }, validateResponses })` (with `OPENAPI_SPEC_PATH` imported from `@reading-list/shared/spec-path`), an empty `/api` router mounted from `backend/src/routes/books.routes.ts` (filled by the stories), and the error handler; `backend/src/server.ts`: `dotenv` → `loadEnv()` → `connectDb()` → `createApp({ validateResponses: false }).listen(port)`; make T024 pass (use a temporary test-only route registered by the test to trigger the 500 case, not a production route)

### Frontend foundation

- [X] T027 Create `frontend/` (Vite 7 + React 19 + TypeScript): `package.json` (`"name": "@reading-list/frontend"`; dependencies `react@19`, `react-dom@19`, `react-router@7`, `@reduxjs/toolkit@2`, `react-redux@9`, `@reading-list/shared`; dev dependencies `vite@7`, `@vitejs/plugin-react`, `vitest@4`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `msw@2`, `@types/react`, `@types/react-dom`; scripts `dev` = `vite`, `build` = `tsc -b && vite build`, `preview`, `test` = `vitest run`, `typecheck` = `tsc -b`, with `noEmit: true` set in `tsconfig.app.json` and `tsconfig.node.json`), `tsconfig.json`/`tsconfig.app.json`/`tsconfig.node.json` extending the base with `jsx: react-jsx`, `index.html` (`<html lang="ru">`, title «Список книг»); remove all template demo files and the template's default export in `App.tsx`
- [X] T028 [P] Create `frontend/vite.config.ts` (React plugin; dev server proxy `/api` → `http://localhost:3000`) and `frontend/vitest.config.ts` (`environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']`, `include: ['tests/**/*.test.{ts,tsx}']`)
- [X] T029 [P] Create MSW test infrastructure: `frontend/tests/msw/handlers.ts` (in-memory book array; handlers for `GET /api/books` with optional `status`, `POST /api/books` returning 201 with the contract `Book` example shape, `PATCH /api/books/:id`; helpers `seedBooks(books)`, `failNext(method, status)` to force 400/404/500/network errors; bodies typed with `@reading-list/shared`), `frontend/tests/msw/server.ts` (`setupServer(...handlers)`), `frontend/tests/setup.ts` (`@testing-library/jest-dom/vitest`; start MSW with `onUnhandledRequest: 'error'`, reset handlers and data after each test, close after all)
- [X] T030 Implement `frontend/src/store/books-api.ts`: RTK Query `booksApi` (`createApi`, `fetchBaseQuery({ baseUrl: new URL('/api', window.location.origin).href })` — an absolute URL, because the Node `Request` used under Vitest/jsdom rejects relative URLs, `tagTypes: ['Book']`, `refetchOnMountOrArgChange: true`) with no endpoints yet (the stories add them with `injectEndpoints`), and `frontend/src/store/store.ts`: `makeStore()` (`configureStore` with `booksApi.reducer`, `booksApi.middleware`), types `RootState`, `AppStore`, `AppDispatch`, typed hooks `useAppDispatch`, `useAppSelector` (research R6)
- [X] T031 Write failing component test `frontend/tests/components/routing.test.tsx` and helper `frontend/tests/render-app.tsx` (`renderApp(initialPath)` renders `<Provider store={makeStore()}>` + `<RouterProvider router={createMemoryRouter(routes, { initialEntries: [initialPath] })}>` and returns the router): `/unknown-page` shows a heading «Страница не найдена» and a link «К списку книг» to `/`; `/` shows the heading «Список книг»
- [X] T032 Implement `frontend/src/router.tsx` (named export `routes`: `/` → `BookListPage`, `/books/new` → `AddBookPage`, `*` → `NotFoundPage`; named export `createAppRouter()` = `createBrowserRouter(routes)`; no `React.lazy`), placeholder pages `frontend/src/pages/book-list-page.tsx` (heading «Список книг») and `frontend/src/pages/add-book-page.tsx` (heading «Добавить книгу»), `frontend/src/pages/not-found-page.tsx`, `frontend/src/app.tsx` (`export function App()` with `<Provider>` + `<RouterProvider>`) and `frontend/src/main.tsx` (creates the store and router, renders `<App />` in `StrictMode`); all named exports; make T031 pass

**Checkpoint**: `npm run typecheck`, `npm run lint`, `npm test` pass from the root; the backend answers
unknown paths with `ROUTE_NOT_FOUND`; the frontend shows the not-found page.

---

## Phase 3: User Story 1 - Add a book to the reading list (Priority: P1) 🎯 MVP

**Goal**: the user opens `/books/new`, enters a title and an author, optionally picks a status, saves,
returns to `/` and sees the book at the top of the list; it stays after a reload.

**Independent Test**: spec US1 Independent Test; quickstart scenarios 2, 3, 4, 5, 5a, 5b, 6; API smoke
test POST calls.

### Tests for User Story 1 (write first, they MUST fail) ⚠️

- [X] T033 [P] [US1] Write failing unit test `backend/tests/unit/book-rules.test.ts` for `validateCreateBookInput(input)` covering data-model.md BR-1…BR-8 exactly as listed (expected case and every error/edge case): `"  Дюна "` → `"Дюна"`; inner spaces kept; `""`, `"   "`, missing title → `TITLE_REQUIRED`; exactly 200 characters accepted, 200 plus outer spaces accepted, 201 → `TITLE_TOO_LONG`; the same for author with 100/101 and `AUTHOR_REQUIRED`/`AUTHOR_TOO_LONG`; empty title and empty author → two details in one result (BR-6); missing status → `want_to_read`, `reading` kept (BR-7); `"done"`, `""`, `"Читаю"` → `STATUS_INVALID` (BR-8); Cyrillic, Latin, digits and punctuation are kept unchanged (spec Edge Cases)
- [X] T034 [P] [US1] Write failing unit test `backend/tests/unit/book.service.create-list.test.ts` (in-memory Mongo): `createBook` with invalid input throws `AppError` `VALIDATION_ERROR` with the details from the rules and saves nothing; valid input saves the trimmed values and returns a `Book` DTO; two books with the same title and author are both saved (no uniqueness); `listBooks()` returns all books ordered by `createdAt` descending, then `_id` descending, including two books with the same `createdAt` (BR-9)
- [X] T035 [P] [US1] Write failing API test `backend/tests/api/books.post.test.ts` against contracts/openapi.yaml `POST /api/books`: 201 with `Location: /api/books/{id}` and a `Book` body (`title` trimmed, default `status` `want_to_read`); 400 `VALIDATION_ERROR` with `details` for `{"title":"   ","author":""}` (both fields), for a 201-character title (`TITLE_TOO_LONG`), for a 1001-character title (contract `maxLength`, still `TITLE_TOO_LONG`), for an unknown status, for an extra field `$where` (`UNKNOWN_FIELD`) and for a missing body; after every rejected request the number of books is unchanged; responses are validated against the contract (`createTestApp`)
- [X] T036 [P] [US1] Write failing API test `backend/tests/api/books.get.test.ts` (part 1, no filter) against `GET /api/books`: 200 `{ items: [] }` for an empty list; after three creates, `items` are newest first and match `Book`
- [X] T037 [P] [US1] Write failing unit test `frontend/tests/unit/book-form.test.ts` for `validateBookDraft(draft)` and `normalizeText(value)`: the same cases as T033 for BR-1…BR-6 (messages from `BOOK_MESSAGES`); a draft without a status is valid and is sent as `want_to_read`
- [X] T038 [P] [US1] Write failing unit test `frontend/tests/unit/api-errors.test.ts` for `toFieldErrors(error: unknown)`: an RTK Query error `{ status: 400, data: ErrorResponse }` with `details` for `title` and `author` → `{ title, author }` messages; unknown fields are ignored; a 500, a `FETCH_ERROR` or a body that is not an `ErrorResponse` → `{}` plus a general message «Не удалось сохранить книгу. Проверьте соединение и попробуйте ещё раз.»
- [X] T039 [P] [US1] Write failing unit test `frontend/tests/unit/add-book-form-slice.test.ts` for data-model.md BR-13 and the `addBookForm` slice: `fieldChanged('title', v)` stores the value and clears only the `title` error; `validationFailed(errors)` and `serverErrorsReceived(errors)` set `fieldErrors`; `saveFailed(message)` keeps the draft values and stores the general message; `saveSucceeded()` resets the draft to empty values and the default status `want_to_read`
- [X] T040 [P] [US1] Write failing component test `frontend/tests/components/add-book-page.test.tsx` (`renderApp('/books/new')`, MSW): filling «Название», «Автор», choosing «Хочу прочитать» and pressing «Сохранить» navigates to `/` and the book is the first list item with title, author and the status text (US1-1); without choosing a status the book has «Хочу прочитать» (US1-2); empty and spaces-only title or author → no request is sent, the message is shown next to the field, the field has `aria-invalid="true"` and `aria-describedby` pointing to the message, focus moves to the first invalid field (US1-3, FR-004, FR-018); a 400 from the server shows its `details` next to the fields; a 500 or network error shows the general message in `role="alert"`, stays on `/books/new` and keeps the entered values (Edge Cases, FR-014); a double click on «Сохранить» sends one request (Edge Cases); the link «Назад к списку» returns to `/`; on `/`, a 500 from `GET /api/books` shows «Не удалось загрузить список книг.» in `role="alert"` with the button «Повторить», and pressing it loads the list; the whole flow works with `user.keyboard`/`user.tab` only (FR-017)

### Implementation for User Story 1

- [X] T041 [US1] Implement `backend/src/services/book-rules.ts`: `normalizeText(value)` (`String.prototype.trim`) and `validateCreateBookInput(input: CreateBookRequest)` → `{ ok: true, value: { title, author, status } } | { ok: false, details: ErrorDetail[] }`, applying data-model.md BR-1…BR-8 to `Book.title`, `Book.author` and `Book.status`; all errors collected (BR-6); messages and limits from `@reading-list/shared`; no Express or Mongoose imports; make T033 pass
- [X] T042 [US1] Implement `createBook(input)` and `listBooks()` in `backend/src/services/book.service.ts`: `createBook` runs `validateCreateBookInput`, throws `validationError(details)` on failure, saves through `BookModel.create` and returns `toBookDto`; `listBooks` uses `BookModel.find().sort({ createdAt: -1, _id: -1 })` (BR-9) and returns `{ items }`; make T034 pass
- [X] T043 [US1] Add `GET /api/books` and `POST /api/books` to `backend/src/routes/books.routes.ts` (HTTP only: read the validated body, call the service, send `200` / `201` with `Location`; errors go to `next`); make T035 and T036 pass
- [X] T044 [P] [US1] Implement `frontend/src/lib/book-form.ts`: `normalizeText`, `validateBookDraft(draft)` (same rules as the backend for data-model.md `Book.title`, `Book.author`, using `TITLE_MAX_LENGTH`, `AUTHOR_MAX_LENGTH`, `BOOK_MESSAGES`), `toCreateBookRequest(draft)` (trimmed values, status default `want_to_read`); make T037 pass
- [X] T045 [P] [US1] Implement `frontend/src/lib/api-errors.ts`: `isErrorResponse(value: unknown)` type guard and `toFieldErrors(error: unknown)`; make T038 pass
- [X] T046 [P] [US1] Implement `frontend/src/lib/status.ts` (part 1): `STATUS_LABELS: Record<BookStatus, string>` with the labels from data-model.md "Value set: Reading Status" and `STATUS_OPTIONS` in the order want_to_read, reading, read
- [X] T047 [US1] Implement `frontend/src/store/add-book-form-slice.ts` (`createSlice` named `addBookForm`; state per data-model.md "Frontend state": draft `title`, `author`, `status`, `fieldErrors`, plus `generalError`; actions from T039; pure reducers using `lib/book-form.ts`) and register it in `frontend/src/store/store.ts`; make T039 pass
- [X] T048 [US1] Add endpoints with `booksApi.injectEndpoints` in `frontend/src/store/books-api.ts`: `listBooks` (query `GET /books`, argument `BookStatus | undefined` reserved for US2, `providesTags: ['Book']`) and `createBook` (`POST /books`, `invalidatesTags: ['Book']`); export `useListBooksQuery`, `useCreateBookMutation`; no optimistic updates (FR-014)
- [X] T049 [P] [US1] Implement `frontend/src/components/book-item.tsx` (`<li>` with the title, «автор: …», and the status as text from `STATUS_LABELS`, FR-019) and `frontend/src/components/book-list.tsx` (`<ul aria-label="Список книг">`, key `book.id`); React escapes the text (no `dangerouslySetInnerHTML`)
- [X] T050 [US1] Implement `frontend/src/components/add-book-form.tsx`: `<form noValidate>` with `<label>`-ed inputs «Название» and «Автор» and a `<select>` «Статус» (default «Хочу прочитать»); messages in `<p id="title-error">` / `<p id="author-error">` linked with `aria-describedby` and `aria-invalid`; general error in `role="alert"`; «Сохранить» disabled while saving; on submit: `validateBookDraft` → dispatch `validationFailed` and focus the first invalid field, else `createBook(...).unwrap()`; on success dispatch `saveSucceeded` and call `onSaved`; on failure dispatch `serverErrorsReceived`/`saveFailed` from `toFieldErrors`; values come from the `addBookForm` slice, so they survive a failed save
- [X] T051 [US1] Implement `frontend/src/pages/add-book-page.tsx` (heading «Добавить книгу», `AddBookForm` with `onSaved={() => navigate('/')}` so the list opens with «Все» selected, link «Назад к списку», `document.title`) and replace the placeholder in `frontend/src/pages/book-list-page.tsx` with: heading «Список книг», link «Добавить книгу» to `/books/new`, `useListBooksQuery(undefined)`, a loading text in `role="status"`, the load error «Не удалось загрузить список книг.» in `role="alert"` with the button «Повторить» (`refetch`), and `BookList`; make T040 pass

**Checkpoint**: US1 works on its own: quickstart scenarios 2–6 and the POST smoke tests pass; books
survive a reload (FR-006).

---

## Phase 4: User Story 2 - View the list and filter it by status (Priority: P2)

**Goal**: filter «Все» / «Хочу прочитать» / «Читаю» / «Прочитано» kept in `?status=`, Back/Forward move
between filters, separate empty-list and no-match messages, newest first.

**Independent Test**: spec US2 Independent Test; quickstart scenarios 1, 7, 8, 9, 10, 11.

### Tests for User Story 2 (write first, they MUST fail) ⚠️

- [X] T052 [P] [US2] Extend `backend/tests/unit/book.service.create-list.test.ts` with BR-10: `listBooks({ status: 'reading' })` returns only `reading` books in BR-9 order; no filter returns all; a filter with no match returns `{ items: [] }` (not an error)
- [X] T053 [P] [US2] Extend `backend/tests/api/books.get.test.ts` (part 2): `?status=reading` → only `reading` books; `?status=read` with no match → 200 `{ items: [] }`; `?status=unknown` → 400 `VALIDATION_ERROR` with a `status` detail; an unknown query parameter → 400; responses match `BookList`
- [X] T054 [P] [US2] Write failing unit test `frontend/tests/unit/status.test.ts` for data-model.md BR-11 and the empty-state rule: `parseStatusFilter('read')` → `read`; `null`, `''`, `'unknown'`, `'READ'`, `'Читаю'` → `'all'`; `emptyStateKind('all', 0)` → `'empty-list'`; `emptyStateKind('read', 0)` → `'no-match'`; any filter with items → `null` (FR-010); `STATUS_LABELS` has a label for every value of `BOOK_STATUSES`
- [X] T055 [P] [US2] Write failing hook test `frontend/tests/unit/use-status-filter.test.tsx` (`renderHook` inside a memory router): no `?status` → `'all'`; `?status=reading` → `reading`; `?status=bogus` → `'all'` without an error; `setFilter('read')` writes `?status=read` as a new history entry (push, not replace); `setFilter('all')` removes the parameter; going back restores the previous filter and going forward again restores the later one (FR-009a)
- [X] T056 [P] [US2] Write failing component test `frontend/tests/components/book-list-page.test.tsx` (`renderApp`, MSW): empty list → «Список пуст.» with the link «Добавьте первую книгу» to `/books/new` (US2-4); with 2 «Читаю» and 3 other books, choosing «Читаю» shows exactly those 2 (US2-1); «Все» shows all 5 (US2-2); «Прочитано» with no match → «Нет книг со статусом «Прочитано».» (US2-3); items are newest first (US2-5); opening `/?status=reading` selects «Читаю» and shows only those books (US2-6); «Читаю» then «Прочитано» then `router.navigate(-1)` → «Читаю» selected again (US2-7), then `router.navigate(1)` → «Прочитано» selected again (FR-009a); `/?status=unknown` → «Все» selected, no error; after a filter change the list is requested again (FR-013); the filter is a labeled radio group operable with Tab and arrow keys only (FR-017, FR-018)

### Implementation for User Story 2

- [X] T057 [US2] Add the optional `status` filter to `listBooks({ status })` in `backend/src/services/book.service.ts` (filter `{ status }` built from the validated `BookStatus` value only, never from the raw query object, constitution V; data-model.md `Book.status`) and pass `req.query.status` from `GET /api/books` in `backend/src/routes/books.routes.ts`; make T052 and T053 pass
- [X] T058 [US2] Complete `frontend/src/lib/status.ts`: `StatusFilter = BookStatus | 'all'`, `FILTER_OPTIONS` («Все» first), `parseStatusFilter(raw: string | null)`, `emptyStateKind(filter, count)`; make T054 pass
- [X] T059 [US2] Implement `frontend/src/hooks/use-status-filter.ts`: `useStatusFilter()` → `[filter, setFilter]` using `useSearchParams` and `parseStatusFilter`; `setFilter` pushes a new history entry and drops `status` for `'all'` (research R5); the filter is never stored in Redux (data-model.md "Frontend state"); make T055 pass
- [X] T060 [P] [US2] Implement `frontend/src/components/status-filter.tsx`: `<fieldset>` with `<legend>Показать</legend>` and one radio input with `<label>` per `FILTER_OPTIONS` entry (status names as text, FR-019); controlled by `filter` / `onChange`
- [X] T061 [US2] Update `frontend/src/pages/book-list-page.tsx`: `useStatusFilter()`, `StatusFilter`, `useListBooksQuery(filter === 'all' ? undefined : filter)` (a new argument refetches, FR-013), and the messages from `emptyStateKind` (empty list with the link to `/books/new`; no-match message with the selected status label); make T056 pass

**Checkpoint**: US1 + US2 work together; the filter lives in the URL and survives a reload and a
copied link.

---

## Phase 5: User Story 3 - Change the status of a book (Priority: P3)

**Goal**: the user changes a book's status from the list in at most two actions; the list shows the
new status only after the server confirms it; on failure the last saved status and an error are
shown; title, author and position do not change.

**Independent Test**: spec US3 Independent Test; quickstart scenarios 12, 13, 14; API smoke test PATCH
call.

### Tests for User Story 3 (write first, they MUST fail) ⚠️

- [X] T062 [P] [US3] Write failing unit test `backend/tests/unit/book.service.update-status.test.ts` (in-memory Mongo): changing `want_to_read` → `reading` returns the updated `Book` with `title`, `author` and `createdAt` unchanged (FR-012); any status can change to any other, including `read` → `reading` (data-model.md "Status transitions"); setting the current status again returns the book with **`updatedAt` unchanged** and performs no write (new rule BR-15, matching data-model.md "valid no-op: … unchanged book"); a valid id that does not exist → `AppError` `BOOK_NOT_FOUND` (BR-12); after a status change the book keeps its position in `listBooks()` (FR-012); two sequential updates from different callers keep the last one (FR-016)
- [X] T063 [P] [US3] Write failing API test `backend/tests/api/books.patch.test.ts` against contracts/openapi.yaml `PATCH /api/books/{id}`: 200 with the updated `Book`; same status → 200 with an unchanged `updatedAt`; 404 `BOOK_NOT_FOUND` for `000000000000000000000000`; 400 with an `id` detail for `not-an-id` and for an uppercase id; 400 with a `status` detail for a missing or unknown status; 400 `UNKNOWN_FIELD` for an extra field `title` (title and author cannot be changed here); responses match the contract
- [X] T064 [P] [US3] Write failing component test `frontend/tests/components/book-item.test.tsx` (`renderApp`, MSW): each book has a `<select>` labeled «Статус книги «<title>»» (FR-018); choosing «Читаю» sends one PATCH and, after the response, the item shows «Читаю» with the same title, author and position (US3-1); with `/?status=reading`, changing a book to «Прочитано» removes it from the view and it appears under «Прочитано» (US3-2); during saving the select is disabled, shows the chosen value and «Сохраняется…» is shown; choosing the status the book already has sends no request; a 500 or network error shows «Не удалось изменить статус. Попробуйте ещё раз.» in `role="alert"` next to the book and the select shows the last saved status (US3-4, FR-014); a 404 shows «Книга не найдена.» and the list is requested again; the change works with the keyboard only (FR-017)

### Implementation for User Story 3

- [X] T065 [US3] Implement `updateBookStatus(id, status)` in `backend/src/services/book.service.ts`: `BookModel.findById(id)`; missing → `bookNotFound()`; same `Book.status` → return `toBookDto` without saving (BR-15); otherwise `BookModel.findByIdAndUpdate(id, { status }, { new: true, runValidators: true })` with no version check (research R9, FR-016) and `bookNotFound()` if it returns `null`; only `Book.status` changes (data-model.md `Book.status`, `Book.createdAt`); make T062 pass
- [X] T066 [US3] Add `PATCH /api/books/:id` to `backend/src/routes/books.routes.ts` (validated `id` and `status` only; send 200 with the book); make T063 pass
- [X] T067 [US3] Add the `updateBookStatus` mutation (`PATCH /books/{id}` with `{ status }`, `invalidatesTags: ['Book']`, no optimistic update) to `frontend/src/store/books-api.ts` and export `useUpdateBookStatusMutation`
- [X] T068 [US3] Add the status control to `frontend/src/components/book-item.tsx`: a `<select>` with `<label>` «Статус книги «<title>»» and options from `STATUS_OPTIONS`; its value is the saved `book.status`, except while a request is pending, when it shows the chosen value, is disabled and «Сохраняется…» is shown next to it; selecting the current status sends nothing; on failure show the message from T064 in `role="alert"` linked with `aria-describedby`, and on 404 show «Книга не найдена.» (the tag invalidation reloads the list); the status stays visible as text (FR-019); make T064 pass

**Checkpoint**: all three stories work independently and together.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T069 [P] Write and pass `backend/tests/api/books.performance.test.ts`: with 500 seeded books (equal numbers per status), `GET /api/books?status=reading` answers in under 1000 ms on the in-memory server (SC-003)
- [X] T070 [P] Write and pass `frontend/tests/components/book-list-performance.test.tsx`: with 500 books from MSW, switching the filter shows the matching books in under 1000 ms measured with `performance.now()` around the user action and `findAllByRole('listitem')` (SC-003); jsdom timing depends on the machine, so if this test proves unstable in CI, keep it as an indicator and treat T069 as the gate
- [X] T071 [P] Write and pass `frontend/tests/components/keyboard-flow.test.tsx`: starting on `/`, using only `user.tab`, `user.keyboard('{Enter}')`, `{Space}` and arrow keys: open «Добавить книгу», add a book, return to the list, select the filter «Хочу прочитать», change the book's status (SC-006, FR-017); every control found by `getByRole(..., { name })` (FR-018)
- [X] T072 Create `scripts/dev.mjs`: starts `npm run dev -w @reading-list/backend` and `npm run dev -w @reading-list/frontend` with `node:child_process` `spawn` (`stdio: 'inherit'`, `shell: true` for Windows), stops both when one exits or on Ctrl+C (single command to run the app, constitution Tooling; no `concurrently` dependency)
- [X] T073 Check security rules: `grep` the code for `mongoose.connection.db`, `.collection(`, `from 'mongodb'`, `dangerouslySetInnerHTML`, `export default` outside the allowed config files, `: any`; confirm `.env` is ignored and `.env.example` has only placeholders; confirm routes import no models (constitution V, VI)
- [X] T074 Run the merge gates from the root and fix every problem: `npm run typecheck`, `npm run lint`, `npm test` (all zero errors); then run every manual scenario in `specs/001-book-reading-list/quickstart.md` (1–15 and the API smoke test) with `docker compose up -d mongo` and `npm run dev`, including the keyboard-only pass and a screen reader check of the labels (FR-018)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies. T001 → T002 → T003; T004–T009 after T003.
- **Foundational (Phase 2)**: after Setup; blocks all stories.
  - Shared: T010 → T011 → T012.
  - Backend: T013 → (T014, T015, T018, T020, T022 in parallel) → T016, T017, T019, T021, T023 → T024 → T025 → T026.
  - Frontend: T027 → (T028, T029) → T030 → T031 → T032.
- **US1 (Phase 3)**: after Foundational.
- **US2 (Phase 4)**: after Foundational. It uses the list page and `listBooks` from US1 (T042, T048, T051), so in practice it follows US1.
- **US3 (Phase 5)**: after Foundational. It uses `book-item.tsx` (T049) and the list page from US1; T064 scenario US3-2 also needs the filter from US2 (T061).
- **Polish (Phase 6)**: after all stories.

### User Story Dependencies

```text
Setup → Foundational → US1 → US2 → US3 → Polish
                         └──────────→ US3 backend (T062, T063, T065, T066) can start after US1 in parallel with US2
```

### Within Each User Story

- Tests first; run them and see them fail for the expected reason (Red), then implement (Green), then refactor.
- Backend: rules → service → route. Frontend: `lib/` → slice → API endpoints → components → pages.
- Commit after each task or logical group with Conventional Commits, test and code in the same commit, for example `feat(backend): add create book endpoint`, `test(frontend): cover status filter parsing`.

### Parallel Opportunities

- Setup: T004, T005, T006, T008, T009 after T003.
- Foundational: T014, T015, T018, T020, T022 in parallel; the frontend chain T027–T032 in parallel with the backend chain.
- US1: all tests T033–T040 in parallel; T044, T045, T046, T049 in parallel.
- US2: tests T052–T056 in parallel; T060 in parallel with T058/T059.
- US3: tests T062–T064 in parallel; backend T065–T066 in parallel with frontend T067–T068 once tests exist.
- Polish: T069, T070, T071 in parallel.

---

## Parallel Example: User Story 1

```bash
# Tests first (all must fail):
Task: "Unit test validateCreateBookInput in backend/tests/unit/book-rules.test.ts"
Task: "Unit test createBook/listBooks in backend/tests/unit/book.service.create-list.test.ts"
Task: "API test POST /api/books in backend/tests/api/books.post.test.ts"
Task: "API test GET /api/books in backend/tests/api/books.get.test.ts"
Task: "Unit test validateBookDraft in frontend/tests/unit/book-form.test.ts"
Task: "Unit test toFieldErrors in frontend/tests/unit/api-errors.test.ts"
Task: "Unit test addBookForm slice in frontend/tests/unit/add-book-form-slice.test.ts"
Task: "Component test add-book page in frontend/tests/components/add-book-page.test.tsx"

# Independent implementation modules:
Task: "frontend/src/lib/book-form.ts", "frontend/src/lib/api-errors.ts",
      "frontend/src/lib/status.ts", "frontend/src/components/book-item.tsx + book-list.tsx"
```

## Parallel Example: User Story 2

```bash
Task: "Extend backend/tests/unit/book.service.create-list.test.ts with BR-10"
Task: "Extend backend/tests/api/books.get.test.ts with the status filter"
Task: "Unit test frontend/tests/unit/status.test.ts"
Task: "Hook test frontend/tests/unit/use-status-filter.test.tsx"
Task: "Component test frontend/tests/components/book-list-page.test.tsx"
```

## Parallel Example: User Story 3

```bash
Task: "Unit test updateBookStatus in backend/tests/unit/book.service.update-status.test.ts"
Task: "API test PATCH in backend/tests/api/books.patch.test.ts"
Task: "Component test frontend/tests/components/book-item.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 Setup → Phase 2 Foundational.
2. Phase 3 US1: books can be added and are listed newest first.
3. **STOP and VALIDATE**: quickstart scenarios 2–6, the POST smoke tests and all merge gates.

### Incremental Delivery

1. Setup + Foundational → skeleton with contract, error format and routing.
2. US1 → MVP: add books, see them after a reload.
3. US2 → filter in the URL, empty and no-match messages.
4. US3 → status changes with error handling.
5. Polish → performance, keyboard flow, security check, quickstart.

Each story is a separate pull request from the feature branch (constitution: PRs under about 400
changed lines, review by another team member).

---

## Notes

- Constrained fields from data-model.md and their implementing tasks: `Book.title` (T010, T019,
  T041, T044), `Book.author` (T010, T019, T041, T044), `Book.status` (T012, T019, T041, T057, T065),
  `Book.createdAt` (T019, T021, T065), `Book.updatedAt` (T019, T021), `Book._id` (T019, T021).
- Rules **BR-14** (contract errors reported per field with Russian messages; T022, T023, T025)
  and **BR-15** (same status → no write, `updatedAt` unchanged; T062, T065) are in the business
  rules table of data-model.md.
- Contract change before implementation: `ROUTE_NOT_FOUND` in `ErrorResponse.code` (T011).
- No migrations are needed: no existing data and no custom indexes (research R8).
- Not part of this feature: removing the Sync Impact Report comment from the constitution (a
  separate `docs(constitution)` change).

---

## Phase 7: Convergence

- [X] T075 Record the visual status design in the requirements: run `/speckit-clarify` (or edit by the team) so that `spec.md` states how the three statuses are told apart beyond text (ribbon length, hatched/solid fill, bookcloth colour, non-text contrast ≥ 3:1, reduced motion) as an extension of FR-019, and add `frontend/src/styles/app.css` to the project structure in `plan.md`; or record explicitly that the visual design is outside the requirements (see `checklists/ux.md` CHK001–CHK006) per FR-019, plan: project structure (unrequested)
- [X] T076 Record the backend start-up decision in `research.md` (new R15) and the project structure in `plan.md`: MongoDB is awaited for at most 5 seconds (`serverSelectionTimeoutMS`), then `DatabaseUnavailableError` prints one clear message with the password hidden and the process exits with code 1 (`backend/src/db/connect.ts`, `backend/src/server.ts`) per plan: server.ts, research R9 (unrequested)
- [X] T077 Link the add-book form's general save error to the save action: write a failing case in `frontend/tests/components/add-book-page.test.tsx` (after a 500 or network error, «Сохранить» has an accessible description equal to the general message), then give the alert in `frontend/src/components/add-book-form.tsx` an id and point the button's `aria-describedby` to it per FR-018 (partial)
- [X] T078 Move the test-only `extraRoutes` option out of the production `createApp` in `backend/src/app.ts` (for example, let `backend/tests/helpers/app.ts` build the test app with the same middleware and the extra route), keeping `backend/tests/api/errors.test.ts` green; or record the option as an intentional test hook in `plan.md` per T026, Constitution IV (unrequested)
