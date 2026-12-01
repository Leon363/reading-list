import { describe, expect, it } from 'vitest';
import { BOOK_STATUSES } from '@reading-list/shared';
import {
  FILTER_OPTIONS,
  STATUS_LABELS,
  emptyStateKind,
  parseStatusFilter,
} from '../../src/lib/status.ts';

describe('parseStatusFilter (BR-11)', () => {
  it.each(['want_to_read', 'reading', 'read'] as const)('reads ?status=%s', (status) => {
    expect(parseStatusFilter(status)).toBe(status);
  });

  it.each([null, '', 'unknown', 'READ', 'Читаю'])('uses "all" for %j', (raw) => {
    expect(parseStatusFilter(raw)).toBe('all');
  });
});

describe('emptyStateKind (FR-010)', () => {
  it('reports an empty list when no filter is selected', () => {
    expect(emptyStateKind('all', 0)).toBe('empty-list');
  });

  it('reports "no match" when a filter is selected', () => {
    expect(emptyStateKind('read', 0)).toBe('no-match');
  });

  it.each(['all', 'reading'] as const)('reports nothing when %s has books', (filter) => {
    expect(emptyStateKind(filter, 3)).toBeNull();
  });
});

describe('labels', () => {
  it('has a label for every status code', () => {
    for (const status of BOOK_STATUSES) {
      expect(STATUS_LABELS[status]).toEqual(expect.any(String));
    }
  });

  it('lists the filter options with «Все» first', () => {
    expect(FILTER_OPTIONS.map((o) => o.label)).toEqual([
      'Все',
      'Хочу прочитать',
      'Читаю',
      'Прочитано',
    ]);
    expect(FILTER_OPTIONS.map((o) => o.value)).toEqual(['all', 'want_to_read', 'reading', 'read']);
  });
});
