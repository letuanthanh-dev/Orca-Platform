import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  server: {
    fs: {
      allow: [__dirname, path.resolve(__dirname, '../tests/unit/frontend')],
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['../tests/unit/frontend/**/*.test.tsx'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
