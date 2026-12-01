import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { ReadingOwl, OWL_DOZE_AFTER_MS } from '../../src/components/reading-owl.tsx';

// The owl is decoration: it falls asleep after 30 s without activity and wakes on any action.

function owl(container: HTMLElement): HTMLElement {
  const element = container.querySelector<HTMLElement>('.reading-owl');
  if (element === null) throw new Error('owl not rendered');
  return element;
}

describe('ReadingOwl', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('dozes off after 30 seconds', () => {
    expect(OWL_DOZE_AFTER_MS).toBe(30_000);
  });

  it('is hidden from assistive technology', () => {
    const { container } = render(<ReadingOwl />);

    expect(owl(container)).toHaveAttribute('aria-hidden', 'true');
  });

  it('is awake at first, asleep after 30 s without activity, awake again on a key press', () => {
    const { container } = render(<ReadingOwl />);
    expect(owl(container)).toHaveAttribute('data-state', 'awake');

    act(() => {
      vi.advanceTimersByTime(OWL_DOZE_AFTER_MS);
    });
    expect(owl(container)).toHaveAttribute('data-state', 'asleep');

    act(() => {
      window.dispatchEvent(new Event('keydown'));
    });
    expect(owl(container)).toHaveAttribute('data-state', 'awake');
  });
});
