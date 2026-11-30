import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// eslint-disable-next-line import/no-default-export
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      'expo-web-browser': path.resolve(__dirname, 'src/test-setup/expo-web-browser-mock.tsx'),
      'react-native-webview': path.resolve(__dirname, 'src/test-setup/webview-mock.tsx'),
      'react-native': path.resolve(__dirname, 'src/test-setup/react-native-mock.tsx'),
    },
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
      reporter: ['lcov'],
    },
  },
});
