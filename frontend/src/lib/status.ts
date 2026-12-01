import { BOOK_STATUSES, type BookStatus } from '@reading-list/shared';

/** Russian labels for the status codes (data-model.md "Value set: Reading Status"). */
export const STATUS_LABELS: Record<BookStatus, string> = {
  want_to_read: 'Хочу прочитать',
  reading: 'Читаю',
  read: 'Прочитано',
};

/** Statuses in display order with their labels. */
export const STATUS_OPTIONS: readonly { value: BookStatus; label: string }[] = BOOK_STATUSES.map(
  (value) => ({ value, label: STATUS_LABELS[value] }),
);
