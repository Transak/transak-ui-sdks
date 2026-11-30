import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  outDir: 'lib',
  dts: true,
  sourcemap: true,
  clean: true,
  minify: true,
  splitting: true,
  target: 'es2022',
});
