import { describe, expect, it } from 'vitest';
import { isValidURL, validateURL } from './validate-url';

describe('isValidURL', () => {
  it('returns true for an absolute URL', () => {
    expect(isValidURL('https://global.transak.com')).toBe(true);
  });

  it('returns false for an empty string', () => {
    expect(isValidURL('')).toBe(false);
  });

  it('returns false for a string that is not a URL', () => {
    expect(isValidURL('not a url')).toBe(false);
  });
});

describe('validateURL', () => {
  it('returns the URL when it is valid', () => {
    expect(validateURL('https://global.transak.com')).toBe('https://global.transak.com');
  });

  it('throws when the URL is invalid', () => {
    expect(() => validateURL('not a url')).toThrow('Invalid URL');
  });
});
