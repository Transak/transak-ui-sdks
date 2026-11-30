import { describe, expect, it } from 'vitest';
import * as sdk from './index';
import { Transak } from './transak';

describe('index', () => {
  it('exports Transak', () => {
    expect(sdk.Transak).toBe(Transak);
  });
});
