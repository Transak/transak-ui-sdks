import path from 'node:path';
import { defineConfig } from 'vitest/config';

export const sharedVitestConfig = defineConfig({
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.*'],
    setupFiles: path.resolve(import.meta.dirname, 'vitest.setup.ts'),
    reporters: ['dot'],
    coverage: {
      provider: 'v8',
      all: true,
      include: ['src/**'],
      exclude: ['src/**/*.types.*', 'src/**/*.test.*', 'src/**/index.ts'],
      reporter: ['lcov', 'text'],
    },
  },
});
