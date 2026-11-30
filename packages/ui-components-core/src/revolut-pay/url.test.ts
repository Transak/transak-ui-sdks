import { describe, it, expect } from 'vitest';

import { buildRevolutPayUrl } from './url';

describe('buildRevolutPayUrl', () => {
  it('builds the LOCAL url with sessionId as a query param', () => {
    expect(buildRevolutPayUrl({ sessionId: 'abc', environment: 'LOCAL' })).toBe('https://revolut-pay-local.transak.com:5030/?sessionId=abc');
  });

  it('builds the DEVELOPMENT url with sessionId as a query param', () => {
    expect(buildRevolutPayUrl({ sessionId: 'abc', environment: 'DEVELOPMENT' })).toBe('https://revolut-pay-dev.transak.com/?sessionId=abc');
  });

  it('builds the STAGING url with sessionId as a query param', () => {
    expect(buildRevolutPayUrl({ sessionId: 'abc', environment: 'STAGING' })).toBe('https://revolut-pay-stg.transak.com/?sessionId=abc');
  });

  it('builds the PRODUCTION url with sessionId as a query param', () => {
    expect(buildRevolutPayUrl({ sessionId: 'abc', environment: 'PRODUCTION' })).toBe('https://revolut-pay.transak.com/?sessionId=abc');
  });

  it('adds paymentToken as a query param when given', () => {
    expect(buildRevolutPayUrl({ sessionId: 'abc', environment: 'STAGING', paymentToken: 'tok-1' })).toBe(
      'https://revolut-pay-stg.transak.com/?sessionId=abc&paymentToken=tok-1',
    );
  });

  it('leaves paymentToken out when it is empty', () => {
    expect(buildRevolutPayUrl({ sessionId: 'abc', environment: 'STAGING', paymentToken: '' })).toBe(
      'https://revolut-pay-stg.transak.com/?sessionId=abc',
    );
  });

  it('encodes special characters in sessionId and paymentToken', () => {
    expect(buildRevolutPayUrl({ sessionId: 'a b/c?d', environment: 'STAGING', paymentToken: 'x&y' })).toBe(
      'https://revolut-pay-stg.transak.com/?sessionId=a+b%2Fc%3Fd&paymentToken=x%26y',
    );
  });

  it('throws when sessionId is empty', () => {
    expect(() => buildRevolutPayUrl({ sessionId: '', environment: 'STAGING' })).toThrow();
  });

  it('throws when environment is not one of the allowed values', () => {
    // @ts-expect-error — testing runtime validation of an invalid environment value
    expect(() => buildRevolutPayUrl({ sessionId: 'abc', environment: 'staging' })).toThrow();
  });
});
