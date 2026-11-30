import { describe, it, expect } from 'vitest';

import { IFRAME_LOAD_TIMEOUT_MS } from './iframe';

describe('IFRAME_LOAD_TIMEOUT_MS', () => {
  it('is 30 seconds', () => {
    expect(IFRAME_LOAD_TIMEOUT_MS).toBe(30_000);
  });
});
