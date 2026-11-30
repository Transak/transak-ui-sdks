import path from 'node:path';
import { defineConfig } from 'vite';

const SRC_DIR = path.resolve(import.meta.dirname, 'src');

export default defineConfig({
  resolve: {
    alias: [
      { find: /^(Assets|Components|Constants|Types|Utils)\//, replacement: `${SRC_DIR}/$1/` },
      { find: /^package\.json$/, replacement: path.resolve(import.meta.dirname, 'package.json') },
    ],
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.*'],
    setupFiles: 'vitest.setup.ts',
    reporters: ['dot'],
    coverage: {
      provider: 'v8',
      all: true,
      include: ['src/**'],
      exclude: ['src/**/*.types.*', 'src/**/*.test.*', 'src/**/index.ts', 'src/test-setup/**'],
      reporter: ['lcov', 'text'],
    },
  },
});
