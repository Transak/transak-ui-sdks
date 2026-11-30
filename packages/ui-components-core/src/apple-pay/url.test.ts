import { describe, it, expect } from 'vitest';

import { buildApplePayUrl } from './url';

describe('buildApplePayUrl', () => {
  it('builds the LOCAL url with sessionId as a query param', () => {
    expect(buildApplePayUrl({ sessionId: 'abc', environment: 'LOCAL' })).toBe('https://apple-pay-local.transak.com:5015/?sessionId=abc');
  });

  it('builds the DEVELOPMENT url with sessionId as a query param', () => {
    expect(buildApplePayUrl({ sessionId: 'abc', environment: 'DEVELOPMENT' })).toBe('https://apple-pay-dev.transak.com/?sessionId=abc');
  });

  it('builds the STAGING url with sessionId as a query param', () => {
    expect(buildApplePayUrl({ sessionId: 'abc', environment: 'STAGING' })).toBe('https://apple-pay-stg.transak.com/?sessionId=abc');
  });

  it('builds the PRODUCTION url with sessionId as a query param', () => {
    expect(buildApplePayUrl({ sessionId: 'abc', environment: 'PRODUCTION' })).toBe('https://apple-pay.transak.com/?sessionId=abc');
  });

  it('encodes special characters in sessionId', () => {
    expect(buildApplePayUrl({ sessionId: 'a b/c?d', environment: 'STAGING' })).toBe('https://apple-pay-stg.transak.com/?sessionId=a+b%2Fc%3Fd');
  });

  it('throws when sessionId is empty', () => {
    expect(() => buildApplePayUrl({ sessionId: '', environment: 'STAGING' })).toThrow();
  });

  it('throws when environment is not one of the allowed values', () => {
    // @ts-expect-error — testing runtime validation of an invalid environment value
    expect(() => buildApplePayUrl({ sessionId: 'abc', environment: 'staging' })).toThrow();
  });
});
