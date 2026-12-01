import { createBrowserRouter, type RouteObject } from 'react-router';
import { AddBookPage } from './pages/add-book-page.tsx';
import { BookListPage } from './pages/book-list-page.tsx';
import { NotFoundPage } from './pages/not-found-page.tsx';

// Named page components and no React.lazy: lazy loading would need default exports, which the
// constitution forbids (Principle VI).
export const routes: RouteObject[] = [
  { path: '/', element: <BookListPage /> },
  { path: '/books/new', element: <AddBookPage /> },
  { path: '*', element: <NotFoundPage /> },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
