import { describe, it, expect } from 'vitest';

import { buildApplePayUrl } from './url';

describe('buildApplePayUrl', () => {
  it('builds the sandbox url with sessionId as a query param', () => {
    expect(buildApplePayUrl({ sessionId: 'abc', environment: 'sandbox' })).toBe('https://apple-pay-stg.transak.com/?sessionId=abc');
  });

  it('builds the production url with sessionId as a query param', () => {
    expect(buildApplePayUrl({ sessionId: 'abc', environment: 'production' })).toBe('https://apple-pay.transak.com/?sessionId=abc');
  });

  it('encodes special characters in sessionId', () => {
    expect(buildApplePayUrl({ sessionId: 'a b/c?d', environment: 'sandbox' })).toBe('https://apple-pay-stg.transak.com/?sessionId=a+b%2Fc%3Fd');
  });

  it('throws when sessionId is empty', () => {
    expect(() => buildApplePayUrl({ sessionId: '', environment: 'sandbox' })).toThrow();
  });

  it('throws when environment is not one of the allowed values', () => {
    // @ts-expect-error — testing runtime validation of an invalid environment value
    expect(() => buildApplePayUrl({ sessionId: 'abc', environment: 'staging' })).toThrow();
  });
});
