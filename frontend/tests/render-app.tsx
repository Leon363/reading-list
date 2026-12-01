import { render, type RenderResult } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from '../src/router.tsx';
import { makeStore, type AppStore } from '../src/store/store.ts';

export interface RenderedApp extends RenderResult {
  router: ReturnType<typeof createMemoryRouter>;
  store: AppStore;
}

/** Renders the real app (real store, real routes) at the given address, with a memory router. */
export function renderApp(initialPath = '/'): RenderedApp {
  const store = makeStore();
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] });
  const result = render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return { ...result, router, store };
}
