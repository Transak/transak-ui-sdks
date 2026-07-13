import { describe, it, expect } from 'vitest';

import { buildKycUrl } from './url';

describe('buildKycUrl', () => {
  it('builds the LOCAL url with sessionId as a query param', () => {
    expect(buildKycUrl({ sessionId: 'abc', environment: 'LOCAL' })).toBe('https://kyc-local.transak.com:5040/?sessionId=abc');
  });

  it('builds the DEVELOPMENT url with sessionId as a query param', () => {
    expect(buildKycUrl({ sessionId: 'abc', environment: 'DEVELOPMENT' })).toBe('https://kyc-dev.transak.com/?sessionId=abc');
  });

  it('builds the STAGING url with sessionId as a query param', () => {
    expect(buildKycUrl({ sessionId: 'abc', environment: 'STAGING' })).toBe('https://kyc-stg.transak.com/?sessionId=abc');
  });

  it('builds the PRODUCTION url with sessionId as a query param', () => {
    expect(buildKycUrl({ sessionId: 'abc', environment: 'PRODUCTION' })).toBe('https://kyc.transak.com/?sessionId=abc');
  });

  it('encodes special characters in sessionId', () => {
    expect(buildKycUrl({ sessionId: 'a b/c?d', environment: 'STAGING' })).toBe('https://kyc-stg.transak.com/?sessionId=a+b%2Fc%3Fd');
  });

  it('throws when sessionId is empty', () => {
    expect(() => buildKycUrl({ sessionId: '', environment: 'STAGING' })).toThrow();
  });

  it('throws when environment is not one of the allowed values', () => {
    // @ts-expect-error — testing runtime validation of an invalid environment value
    expect(() => buildKycUrl({ sessionId: 'abc', environment: 'staging' })).toThrow();
  });
});
