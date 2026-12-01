import { useRef, type SyntheticEvent } from 'react';
import { useCreateBookMutation } from '../store/books-api.ts';
import { useAppDispatch, useAppSelector } from '../store/store.ts';
import {
  fieldChanged,
  saveSucceeded,
  serverErrorsReceived,
  validationFailed,
} from '../store/add-book-form-slice.ts';
import { toCreateBookRequest, validateBookDraft, type BookField } from '../lib/book-form.ts';
import { toFieldErrors } from '../lib/api-errors.ts';
import { STATUS_OPTIONS } from '../lib/status.ts';

interface AddBookFormProps {
  onSaved: () => void;
}

const FIELD_ORDER: readonly Exclude<BookField, 'status'>[] = ['title', 'author'];

/**
 * The add-book form. Values and errors live in the `addBookForm` slice, so they survive a failed
 * save. Messages are linked to their fields for screen readers (FR-018).
 */
export function AddBookForm({ onSaved }: AddBookFormProps) {
  const dispatch = useAppDispatch();
  const form = useAppSelector((state) => state.addBookForm);
  const [createBook, { isLoading }] = useCreateBookMutation();
  const submitting = useRef(false);
  const inputs = {
    title: useRef<HTMLInputElement>(null),
    author: useRef<HTMLInputElement>(null),
  };

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return; // a second click while saving creates nothing (Edge Cases)

    const errors = validateBookDraft(form);
    const firstInvalid = FIELD_ORDER.find((field) => errors[field] !== undefined);
    if (firstInvalid !== undefined) {
      dispatch(validationFailed(errors));
      inputs[firstInvalid].current?.focus();
      return;
    }

    submitting.current = true;
    try {
      await createBook(toCreateBookRequest(form)).unwrap();
      dispatch(saveSucceeded());
      onSaved();
    } catch (error: unknown) {
      const saveErrors = toFieldErrors(error);
      dispatch(serverErrorsReceived(saveErrors));
      const firstServerInvalid = FIELD_ORDER.find(
        (field) => saveErrors.fieldErrors[field] !== undefined,
      );
      if (firstServerInvalid !== undefined) inputs[firstServerInvalid].current?.focus();
    } finally {
      submitting.current = false;
    }
  }

  function textField(field: 'title' | 'author', label: string) {
    const error = form.fieldErrors[field];
    const errorId = `${field}-error`;
    return (
      <div className="field">
        <label htmlFor={`book-${field}`}>{label}</label>
        <input
          id={`book-${field}`}
          ref={inputs[field]}
          type="text"
          value={form[field]}
          aria-invalid={error !== undefined}
          aria-describedby={error === undefined ? undefined : errorId}
          onChange={(event) => dispatch(fieldChanged(field, event.target.value))}
        />
        {error !== undefined && (
          <span id={errorId} className="field-error">
            {error}
          </span>
        )}
      </div>
    );
  }

  return (
    <form noValidate className="book-form" onSubmit={(event) => void handleSubmit(event)}>
      {textField('title', 'Название')}
      {textField('author', 'Автор')}
      <div className="field">
        <label htmlFor="book-status">Статус</label>
        {/* The ribbon previews how the book will look in the list. */}
        <div
          className="status-choice"
          data-status={form.status === '' ? 'want_to_read' : form.status}
        >
          <span className="ribbon" aria-hidden="true" />
          <select
            id="book-status"
            className="status-select"
            value={form.status}
            onChange={(event) => dispatch(fieldChanged('status', event.target.value))}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      {form.generalError !== null && (
        <p id="save-error" role="alert" className="alert">
          {form.generalError}
        </p>
      )}
      <div className="form-actions">
        {/* FR-018: the general save error is linked to the action it describes. */}
        <button
          type="submit"
          className="button"
          disabled={isLoading}
          aria-describedby={form.generalError === null ? undefined : 'save-error'}
        >
          Сохранить
        </button>
      </div>
    </form>
  );
}
