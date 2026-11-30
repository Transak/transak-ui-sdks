import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const SRC_DIR = path.resolve(import.meta.dirname, 'src');

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^react-native$/, replacement: path.resolve(import.meta.dirname, 'src/test-setup/react-native-mock.ts') },
      { find: /^react-native-webview$/, replacement: path.resolve(import.meta.dirname, 'src/test-setup/webview-mock.tsx') },
      { find: /^react-native-inappbrowser-reborn$/, replacement: path.resolve(import.meta.dirname, 'src/test-setup/inappbrowser-mock.ts') },
      { find: /^(Constants|Types|Utils)\//, replacement: `${SRC_DIR}/$1/` },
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
