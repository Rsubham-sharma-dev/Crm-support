import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite is the dev server + bundler for the React app.
// It runs on http://localhost:5173 by default.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:4000', '/health': 'http://localhost:4000' } },
});
