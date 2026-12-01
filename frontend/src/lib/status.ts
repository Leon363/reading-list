import { BOOK_STATUSES, isBookStatus, type BookStatus } from '@reading-list/shared';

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

/** The list filter: one status or "all" («Все»). */
export type StatusFilter = BookStatus | 'all';

export const FILTER_OPTIONS: readonly { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Все' },
  ...STATUS_OPTIONS,
];

/** BR-11: reads the filter from `?status=`; a missing, empty or unknown value means "all". */
export function parseStatusFilter(raw: string | null): StatusFilter {
  return isBookStatus(raw) ? raw : 'all';
}

export type EmptyStateKind = 'empty-list' | 'no-match';

/** FR-010: different messages for an empty list and for a filter without matches. */
export function emptyStateKind(filter: StatusFilter, count: number): EmptyStateKind | null {
  if (count > 0) return null;
  return filter === 'all' ? 'empty-list' : 'no-match';
}
