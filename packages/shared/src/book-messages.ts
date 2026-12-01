// Single source for the book field limits and the Russian user-facing messages.
// Used by the backend rules, the contract error mapping (BR-14) and the frontend form rules.

/** data-model.md `Book.title`: 1–200 characters after trimming. */
export const TITLE_MAX_LENGTH = 200;

/** data-model.md `Book.author`: 1–100 characters after trimming. */
export const AUTHOR_MAX_LENGTH = 100;

export const BOOK_MESSAGES = {
  TITLE_REQUIRED: 'Укажите название книги.',
  TITLE_TOO_LONG: `Название не может быть длиннее ${String(TITLE_MAX_LENGTH)} символов.`,
  TITLE_NOT_TEXT: 'Название должно быть текстом.',
  AUTHOR_REQUIRED: 'Укажите автора книги.',
  AUTHOR_TOO_LONG: `Имя автора не может быть длиннее ${String(AUTHOR_MAX_LENGTH)} символов.`,
  AUTHOR_NOT_TEXT: 'Имя автора должно быть текстом.',
  STATUS_INVALID: 'Выберите статус: «Хочу прочитать», «Читаю» или «Прочитано».',
  UNKNOWN_FIELD: 'Неизвестное поле.',
  INVALID_ID: 'Неверный идентификатор книги.',
  VALIDATION_SUMMARY: 'Проверьте введённые данные.',
  INVALID_JSON: 'Тело запроса должно быть корректным JSON.',
  BOOK_NOT_FOUND: 'Книга не найдена.',
  ROUTE_NOT_FOUND: 'Ресурс не найден.',
  INTERNAL: 'Что-то пошло не так. Попробуйте ещё раз.',
} as const;

export type BookMessageKey = keyof typeof BOOK_MESSAGES;
