import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { BookDraft, BookField, FieldErrors } from '../lib/book-form.ts';
import type { SaveErrors } from '../lib/api-errors.ts';

// The add-book form draft (data-model.md "Frontend state", BR-13). It lives in the store so the
// entered values survive a failed save.

export interface AddBookFormState extends BookDraft {
  fieldErrors: FieldErrors;
  /** A failed save that is not tied to a field, for example a network error. */
  generalError: string | null;
}

export const initialAddBookFormState: AddBookFormState = {
  title: '',
  author: '',
  status: 'want_to_read',
  fieldErrors: {},
  generalError: null,
};

const addBookFormSlice = createSlice({
  name: 'addBookForm',
  initialState: initialAddBookFormState,
  reducers: {
    fieldChanged: {
      reducer(state, action: PayloadAction<{ field: BookField; value: string }>) {
        const { field, value } = action.payload;
        if (field === 'status') {
          state.status = value as BookDraft['status'];
        } else {
          state[field] = value;
        }
        const { [field]: _cleared, ...otherErrors } = state.fieldErrors;
        state.fieldErrors = otherErrors;
      },
      prepare(field: BookField, value: string) {
        return { payload: { field, value } };
      },
    },
    validationFailed(state, action: PayloadAction<FieldErrors>) {
      state.fieldErrors = action.payload;
      state.generalError = null;
    },
    serverErrorsReceived(state, action: PayloadAction<SaveErrors>) {
      state.fieldErrors = action.payload.fieldErrors;
      state.generalError = action.payload.generalError;
    },
    saveFailed(state, action: PayloadAction<string>) {
      state.generalError = action.payload;
    },
    saveSucceeded() {
      return initialAddBookFormState;
    },
  },
});

export const { fieldChanged, validationFailed, serverErrorsReceived, saveFailed, saveSucceeded } =
  addBookFormSlice.actions;

export const addBookFormReducer = addBookFormSlice.reducer;
