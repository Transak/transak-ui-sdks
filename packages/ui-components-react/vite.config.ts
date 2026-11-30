import { defineConfig, mergeConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { sharedVitestConfig } from '../../vitest.shared';

// eslint-disable-next-line import/no-default-export
export default mergeConfig(
  sharedVitestConfig,
  defineConfig({
    plugins: [react()],
  }),
);
