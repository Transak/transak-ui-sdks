import path from 'node:path';
import { defineConfig, mergeConfig } from 'vite';
import { sharedVitestConfig } from '../../vitest.shared';

const SRC_DIR = path.resolve(import.meta.dirname, 'src');

export default mergeConfig(
  sharedVitestConfig,
  defineConfig({
    resolve: {
      alias: [
        { find: /^(Assets|Components|Constants|Types|Utils)\//, replacement: `${SRC_DIR}/$1/` },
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
