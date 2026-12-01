import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useIdle } from '../../src/hooks/use-idle.ts';

// useIdle(ms): true after `ms` without any user activity; any activity resets it.

describe('useIdle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('is not idle at first', () => {
    const { result } = renderHook(() => useIdle(30_000));

    expect(result.current).toBe(false);
  });

  it('becomes idle after the timeout without activity', () => {
    const { result } = renderHook(() => useIdle(30_000));

    act(() => {
      vi.advanceTimersByTime(29_999);
    });
    expect(result.current).toBe(false);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe(true);
  });

  it.each(['pointermove', 'pointerdown', 'keydown', 'scroll', 'wheel', 'touchstart'])(
    'wakes up on %s and starts counting again',
    (eventName) => {
      const { result } = renderHook(() => useIdle(30_000));
      act(() => {
        vi.advanceTimersByTime(30_000);
      });
      expect(result.current).toBe(true);

      act(() => {
        window.dispatchEvent(new Event(eventName));
      });
      expect(result.current).toBe(false);

      act(() => {
        vi.advanceTimersByTime(29_999);
      });
      expect(result.current).toBe(false);
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(result.current).toBe(true);
    },
  );

  it('postpones idleness while the person keeps acting', () => {
    const { result } = renderHook(() => useIdle(30_000));

    for (let step = 0; step < 5; step += 1) {
      act(() => {
        vi.advanceTimersByTime(20_000);
        window.dispatchEvent(new Event('keydown'));
      });
    }

    expect(result.current).toBe(false);
  });

  it('stops listening and counting after unmount', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderHook(() => useIdle(30_000));

    unmount();

    expect(remove).toHaveBeenCalledWith('keydown', expect.any(Function));
    expect(vi.getTimerCount()).toBe(0);
    remove.mockRestore();
  });
});
