import { defineConfig, mergeConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { sharedVitestConfig } from '../../vitest.shared';

// eslint-disable-next-line import/no-default-export
export default mergeConfig(
  sharedVitestConfig,
  defineConfig({
    plugins: [react()],
    resolve: {
      alias: {
        'expo-web-browser': path.resolve(__dirname, 'src/test-setup/expo-web-browser-mock.tsx'),
        'react-native-webview': path.resolve(__dirname, 'src/test-setup/webview-mock.tsx'),
        'react-native': path.resolve(__dirname, 'src/test-setup/react-native-mock.tsx'),
        'package.json': path.resolve(__dirname, 'package.json'),
      },
    },
    test: {
      coverage: {
        exclude: ['src/test-setup/**'],
      },
    },
  }),
);
