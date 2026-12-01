import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { parseStatusFilter, type StatusFilter } from '../lib/status.ts';

/**
 * The status filter kept in the page address (FR-009a, research R5). The address is its only
 * source: it is not stored in Redux. Each change adds a history entry, so Back and Forward move
 * between filters, and a copied link opens the same filter.
 */
export function useStatusFilter(): [StatusFilter, (filter: StatusFilter) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = parseStatusFilter(searchParams.get('status'));

  const setFilter = useCallback(
    (next: StatusFilter) => {
      setSearchParams((current) => {
        const params = new URLSearchParams(current);
        if (next === 'all') {
          params.delete('status');
        } else {
          params.set('status', next);
        }
        return params;
      });
    },
    [setSearchParams],
  );

  return [filter, setFilter];
}
