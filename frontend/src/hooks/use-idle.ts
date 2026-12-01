import { useEffect, useState } from 'react';

/** Events that count as the person using the page. */
const ACTIVITY_EVENTS = [
  'pointermove',
  'pointerdown',
  'keydown',
  'scroll',
  'wheel',
  'touchstart',
] as const;

/**
 * Returns true after `timeoutMs` without any activity on the page, and false again as soon as
 * the person moves the pointer, presses a key, scrolls or touches the screen.
 */
export function useIdle(timeoutMs: number): boolean {
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    let timer = window.setTimeout(() => {
      setIdle(true);
    }, timeoutMs);

    function onActivity() {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setIdle(true);
      }, timeoutMs);
    }

    for (const name of ACTIVITY_EVENTS) {
      window.addEventListener(name, onActivity, { passive: true });
    }
    return () => {
      window.clearTimeout(timer);
      for (const name of ACTIVITY_EVENTS) {
        window.removeEventListener(name, onActivity);
      }
    };
  }, [timeoutMs]);

  return idle;
}
