import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { booksApi } from './books-api.ts';
import { addBookFormReducer } from './add-book-form-slice.ts';

const rootReducer = combineReducers({
  [booksApi.reducerPath]: booksApi.reducer,
  addBookForm: addBookFormReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

/** Creates a fresh store: one per app start, one per test. */
export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(booksApi.middleware),
    ...(preloadedState === undefined ? {} : { preloadedState }),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
