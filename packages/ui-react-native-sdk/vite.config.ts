import path from 'node:path';
import { defineConfig, mergeConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { sharedVitestConfig } from '../../vitest.shared';

const SRC_DIR = path.resolve(import.meta.dirname, 'src');

export default mergeConfig(
  sharedVitestConfig,
  defineConfig({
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
      coverage: {
        exclude: ['src/test-setup/**'],
      },
    },
  }),
);
