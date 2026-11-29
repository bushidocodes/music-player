import { defineConfig } from 'vitest/config';

// Server-side tests run in Node. Kept separate from vite.config.ts, which is
// scoped to the browser build (root: 'browser').
export default defineConfig({
  test: {
    environment: 'node',
    include: [
      'server/**/*.test.ts',
      'browser/react/**/*.test.ts',
      'browser/react/**/*.test.tsx',
    ],
    coverage: {
      provider: 'v8',
      include: ['server/**/*.ts'],
      exclude: ['server/**/*.test.ts'],
      reporter: ['text', 'lcov'],
      reportsDirectory: 'coverage',
    },
  },
});
