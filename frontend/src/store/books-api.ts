import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

/**
 * RTK Query API for the books resource (research R6). Endpoints are added by the user stories
 * with `injectEndpoints`. Every mutation invalidates the `Book` tag, so the list is loaded again
 * after each change, and `refetchOnMountOrArgChange` reloads it on each filter change (FR-013).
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
