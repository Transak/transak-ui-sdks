import { defineConfig } from 'tsup';
import { sharedTsupConfig } from '../../tsup.base';

// eslint-disable-next-line import/no-default-export
export default defineConfig({
  ...sharedTsupConfig,
  format: ['esm', 'cjs'],
  treeshake: true,
  external: ['react', 'react/jsx-runtime', 'react-native', 'react-native-webview'],
});
