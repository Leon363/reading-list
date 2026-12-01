import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the frontend calls /api on its own origin; Vite forwards it to the backend.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
