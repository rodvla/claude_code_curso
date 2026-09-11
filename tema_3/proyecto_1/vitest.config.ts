import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: false,
    environment: 'node',
    include: ['src/**/*.{test,spec}.ts'],
    reporters: ['default'],
    // better-sqlite3 is a native module; running tests in a single fork keeps
    // the native handles predictable and avoids "Worker exited unexpectedly"
    // crashes when many tests open their own :memory: databases.
    pool: 'forks',
    poolOptions: {
      forks: {
        singleFork: true,
      },
    },
  },
});
