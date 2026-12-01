import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { useStatusFilter } from '../../src/hooks/use-status-filter.ts';

// FR-009a, BR-11: the filter lives only in the page address (?status=).

function renderFilter(initialPath: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[initialPath]}>{children}</MemoryRouter>
  );
  return renderHook(
    () => {
      const [filter, setFilter] = useStatusFilter();
      return { filter, setFilter, location: useLocation(), navigate: useNavigate() };
    },
    { wrapper },
  );
}

describe('useStatusFilter', () => {
  it('is "all" without ?status', () => {
    expect(renderFilter('/').result.current.filter).toBe('all');
  });

  it('reads ?status=reading', () => {
    expect(renderFilter('/?status=reading').result.current.filter).toBe('reading');
  });

  it('is "all" for an unknown value, without an error', () => {
    expect(renderFilter('/?status=bogus').result.current.filter).toBe('all');
  });

  it('writes the filter to the address as a new history entry', () => {
    const { result } = renderFilter('/');

    act(() => {
      result.current.setFilter('read');
    });
    expect(result.current.location.search).toBe('?status=read');
    expect(result.current.filter).toBe('read');

    act(() => {
      void result.current.navigate(-1);
    });
    expect(result.current.filter).toBe('all');
  });

  it('removes the parameter for "all"', () => {
    const { result } = renderFilter('/?status=reading');

    act(() => {
      result.current.setFilter('all');
    });

    expect(result.current.location.search).toBe('');
    expect(result.current.filter).toBe('all');
  });

  it('moves between filters with Back and Forward', () => {
    const { result } = renderFilter('/');

    act(() => {
      result.current.setFilter('reading');
    });
    act(() => {
      result.current.setFilter('read');
    });
    act(() => {
      void result.current.navigate(-1);
    });
    expect(result.current.filter).toBe('reading');

    act(() => {
      void result.current.navigate(1);
    });
    expect(result.current.filter).toBe('read');
  });
});
