import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    setupFiles: ['./tests/setup.js'],
    testTimeout: 15000,
    hookTimeout: 15000,
    // Run test files sequentially so they share one database cleanly
    // (each suite resets its own data in before/after hooks).
    fileParallelism: false,
  },
});