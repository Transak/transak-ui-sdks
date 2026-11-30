import type { Options } from 'tsup';

export const sharedTsupConfig = {
  entry: ['src/index.ts'],
  dts: true,
  sourcemap: true,
  clean: true,
  target: 'es2022',
} satisfies Options;
