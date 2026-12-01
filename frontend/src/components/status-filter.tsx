import { FILTER_OPTIONS, type StatusFilter as StatusFilterValue } from '../lib/status.ts';

interface StatusFilterProps {
  value: StatusFilterValue;
  onChange: (value: StatusFilterValue) => void;
}

/**
 * The filter as a native radio group: Tab reaches it, arrow keys move between options
 * (FR-017), and every option has a text label (FR-018, FR-019).
 */
export function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <fieldset className="status-filter">
      <legend>Показать</legend>
      {FILTER_OPTIONS.map((option) => (
        <label key={option.value} className="filter-option">
          {option.value !== 'all' && (
            <span className="ribbon" data-status={option.value} aria-hidden="true" />
          )}
          <input
            type="radio"
            name="status-filter"
            value={option.value}
            checked={option.value === value}
            onChange={() => {
              onChange(option.value);
            }}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
