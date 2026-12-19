// Configures Vite with the React plugin, local API proxy, and manual chunk splitting.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:5001',
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              // Isolate React core and routing in a long-lived vendor chunk so app edits do not invalidate its cache.
              name: 'vendor',
              test: /node_modules[\\/](react|react-dom|react-router-dom|react-router|scheduler)[\\/]/,
            },
            {
              // Isolate Recharts in its own chunk so the heavy charting library only downloads with StatsSection.
              name: 'charts',
              test: /node_modules[\\/]recharts[\\/]/,
            },
          ],
        },
      },
    },
  },
});
