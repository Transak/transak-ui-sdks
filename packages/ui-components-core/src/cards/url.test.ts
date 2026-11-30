import { describe, it, expect } from 'vitest';

import { buildCardUrl } from './url';

describe('buildCardUrl', () => {
  it('builds the LOCAL url with sessionId as a query param', () => {
    expect(buildCardUrl({ sessionId: 'abc', environment: 'LOCAL' })).toBe('https://card-local.transak.com:5015/?sessionId=abc');
  });

  it('builds the DEVELOPMENT url with sessionId as a query param', () => {
    expect(buildCardUrl({ sessionId: 'abc', environment: 'DEVELOPMENT' })).toBe('https://card-dev.transak.com/?sessionId=abc');
  });

  it('builds the STAGING url with sessionId as a query param', () => {
    expect(buildCardUrl({ sessionId: 'abc', environment: 'STAGING' })).toBe('https://card-stg.transak.com/?sessionId=abc');
  });

  it('builds the PRODUCTION url with sessionId as a query param', () => {
    expect(buildCardUrl({ sessionId: 'abc', environment: 'PRODUCTION' })).toBe('https://card.transak.com/?sessionId=abc');
  });

  it('encodes special characters in sessionId', () => {
    expect(buildCardUrl({ sessionId: 'a b/c?d', environment: 'STAGING' })).toBe('https://card-stg.transak.com/?sessionId=a+b%2Fc%3Fd');
  });

  it('throws when sessionId is empty', () => {
    expect(() => buildCardUrl({ sessionId: '', environment: 'STAGING' })).toThrow();
  });

  it('throws when environment is not one of the allowed values', () => {
    // @ts-expect-error — testing runtime validation of an invalid environment value
    expect(() => buildCardUrl({ sessionId: 'abc', environment: 'staging' })).toThrow();
  });
});
