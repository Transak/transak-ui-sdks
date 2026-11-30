import { describe, it, expect } from 'vitest';

import { expectedOriginOf } from './origin';

describe('expectedOriginOf', () => {
  it('returns the origin for an https url with port', () => {
    expect(expectedOriginOf('https://apple-pay-local.transak.com:5020/?sessionId=abc')).toBe('https://apple-pay-local.transak.com:5020');
  });

  it('returns the origin for an https url on the default port', () => {
    expect(expectedOriginOf('https://pay.transak.com/apple-pay?sessionId=abc')).toBe('https://pay.transak.com');
  });

  it('strips path, query and trailing slash', () => {
    expect(expectedOriginOf('http://localhost:3000/some/path/?x=1')).toBe('http://localhost:3000');
  });

  it('throws on a malformed url', () => {
    expect(() => expectedOriginOf('not-a-url')).toThrow();
  });
});
