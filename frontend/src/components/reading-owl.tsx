import { useIdle } from '../hooks/use-idle.ts';

/** After this long without activity the owl falls asleep over its book. */
export const OWL_DOZE_AFTER_MS = 30_000;

/**
 * A small reading owl next to the page title (decoration only, hidden from screen readers).
 * Awake, it blinks now and then; after 30 s without activity it closes its eyes and dozes over
 * its book; any action wakes it up. All motion is turned off with prefers-reduced-motion.
 */
export function ReadingOwl() {
  const asleep = useIdle(OWL_DOZE_AFTER_MS);

  return (
    <span className="reading-owl" data-state={asleep ? 'asleep' : 'awake'} aria-hidden="true">
      <svg viewBox="0 0 64 64" focusable="false">
        {/* body with soft feather tufts */}
        <path
          className="owl-body"
          d="M12 22 Q11 10 20 12 L26 17 Q32 15 38 17 L44 12 Q53 10 52 22 L52 44 Q52 60 32 60 Q12 60 12 44 Z"
        />
        {/* facial discs */}
        <circle className="owl-face" cx="23.5" cy="31" r="10" />
        <circle className="owl-face" cx="40.5" cy="31" r="10" />
        {/* eyes: white, pupil, a lid that closes over them, and the closed-eye curve */}
        <g className="owl-eye">
          <circle className="owl-eye-white" cx="23.5" cy="31" r="7" />
          <circle className="owl-pupil" cx="24.5" cy="32.5" r="3.4" />
          <rect className="owl-lid" x="16" y="23.5" width="15" height="15" />
          <path className="owl-closed" d="M17.5 31 Q23.5 36 29.5 31" />
        </g>
        <g className="owl-eye">
          <circle className="owl-eye-white" cx="40.5" cy="31" r="7" />
          <circle className="owl-pupil" cx="41.5" cy="32.5" r="3.4" />
          <rect className="owl-lid" x="33" y="23.5" width="15" height="15" />
          <path className="owl-closed" d="M34.5 31 Q40.5 36 46.5 31" />
        </g>
        <path className="owl-beak" d="M29.5 37 L34.5 37 L32 41.5 Z" />
        {/* the open book it reads, with the "reading" ribbon */}
        <path
          className="owl-book"
          d="M15 49 Q23.5 44.5 32 49 Q40.5 44.5 49 49 L49 58 Q40.5 53.5 32 58 Q23.5 53.5 15 58 Z"
        />
        <path className="owl-book-ribbon" d="M33.5 50 L36.5 50 L36.5 62 L35 60.4 L33.5 62 Z" />
      </svg>
      <span className="owl-z">
        <span>z</span>
        <span>z</span>
      </span>
    </span>
  );
}
