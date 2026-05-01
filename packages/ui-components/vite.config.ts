import { defineConfig } from 'vite';

// eslint-disable-next-line import/no-default-export
export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.*'],
    setupFiles: 'vitest.setup.ts',
    reporters: ['dot'],
    coverage: {
      provider: 'v8',
      all: true,
      include: ['src/**'],
      exclude: ['src/**/*.types.*', 'src/**/*.test.*', 'src/**/index.ts'],
      reporter: ['lcov'],
    },
  },
});
