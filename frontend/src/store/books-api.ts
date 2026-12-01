import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  Book,
  BookList,
  BookStatus,
  CreateBookRequest,
  UpdateBookStatusRequest,
} from '@reading-list/shared';

/**
 * RTK Query API for the books resource (research R6). Every mutation invalidates the `Book` tag,
 * so the list is loaded again after each change, and `refetchOnMountOrArgChange` reloads it on
 * each filter change and when the list page opens (FR-013). No optimistic updates (FR-014).
 *
 * The base URL is absolute: the Node `Request` used under Vitest/jsdom rejects relative URLs.
 */
export const booksApi = createApi({
  reducerPath: 'booksApi',
  baseQuery: fetchBaseQuery({ baseUrl: new URL('/api', window.location.origin).href }),
  tagTypes: ['Book'],
  refetchOnMountOrArgChange: true,
  endpoints: () => ({}),
});

const booksEndpoints = booksApi.injectEndpoints({
  endpoints: (build) => ({
    /** GET /books; the status argument is used by the filter (user story 2). */
    listBooks: build.query<BookList, BookStatus | undefined>({
      query: (status) => ({
        url: 'books',
        ...(status === undefined ? {} : { params: { status } }),
      }),
      providesTags: ['Book'],
    }),
    createBook: build.mutation<Book, CreateBookRequest>({
      query: (body) => ({ url: 'books', method: 'POST', body }),
      invalidatesTags: ['Book'],
    }),
    /**
     * PATCH /books/{id}. The list is loaded again after success and after failure too: after a
     * 404 the book may be gone, and after any error the list must show the last saved data.
     */
    updateBookStatus: build.mutation<Book, { id: string; status: BookStatus }>({
      query: ({ id, status }) => ({
        url: `books/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body: { status } satisfies UpdateBookStatusRequest,
      }),
      invalidatesTags: () => ['Book'],
    }),
  }),
});

export const { useListBooksQuery, useCreateBookMutation, useUpdateBookStatusMutation } =
  booksEndpoints;
