import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    setupFiles: ['./tests/setup.js'],
    testTimeout: 15000,
    hookTimeout: 15000,
    fileParallelism: false,
  },
});

// Ensure tests run with NODE_ENV=test for relaxed rate limiting.
process.env.NODE_ENV = process.env.NODE_ENV || 'test';