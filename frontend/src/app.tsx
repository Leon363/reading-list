import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router';
import type { createAppRouter } from './router.tsx';
import type { AppStore } from './store/store.ts';

interface AppProps {
  store: AppStore;
  router: ReturnType<typeof createAppRouter>;
}

export function App({ store, router }: AppProps) {
  return (
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );
}
