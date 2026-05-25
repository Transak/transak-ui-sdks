import { describe, it, expect } from 'vitest';

import { buildGooglePayUrl } from './url';

describe('buildGooglePayUrl', () => {
  it('builds the LOCAL url with sessionId as a query param', () => {
    expect(buildGooglePayUrl({ sessionId: 'abc', environment: 'LOCAL' })).toBe('https://google-pay-local.transak.com:5025/?sessionId=abc');
  });

  it('builds the DEVELOPMENT url with sessionId as a query param', () => {
    expect(buildGooglePayUrl({ sessionId: 'abc', environment: 'DEVELOPMENT' })).toBe('https://google-pay-dev.transak.com/?sessionId=abc');
  });

  it('builds the STAGING url with sessionId as a query param', () => {
    expect(buildGooglePayUrl({ sessionId: 'abc', environment: 'STAGING' })).toBe('https://google-pay-stg.transak.com/?sessionId=abc');
  });

  it('builds the PRODUCTION url with sessionId as a query param', () => {
    expect(buildGooglePayUrl({ sessionId: 'abc', environment: 'PRODUCTION' })).toBe('https://google-pay.transak.com/?sessionId=abc');
  });

  it('encodes special characters in sessionId', () => {
    expect(buildGooglePayUrl({ sessionId: 'a b/c?d', environment: 'STAGING' })).toBe('https://google-pay-stg.transak.com/?sessionId=a+b%2Fc%3Fd');
  });

  it('throws when sessionId is empty', () => {
    expect(() => buildGooglePayUrl({ sessionId: '', environment: 'STAGING' })).toThrow();
  });

  it('throws when environment is not one of the allowed values', () => {
    // @ts-expect-error — testing runtime validation of an invalid environment value
    expect(() => buildGooglePayUrl({ sessionId: 'abc', environment: 'staging' })).toThrow();
  });
});
