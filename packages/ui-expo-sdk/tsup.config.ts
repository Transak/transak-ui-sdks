import { defineConfig } from 'tsup';
import { sharedTsupConfig } from '../../tsup.base';

export default defineConfig({
  ...sharedTsupConfig,
  format: ['cjs', 'esm'],
  outDir: 'lib',
  minify: true,
  splitting: true,
});
