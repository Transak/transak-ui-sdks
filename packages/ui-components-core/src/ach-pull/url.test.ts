import { describe, it, expect } from 'vitest';

import { buildAchPullUrl } from './url';

describe('buildAchPullUrl', () => {
  it('builds the LOCAL url with sessionId as a query param', () => {
    expect(buildAchPullUrl({ sessionId: 'abc', environment: 'LOCAL' })).toBe('https://ach-pull-local.transak.com:5030/?sessionId=abc');
  });

  it('builds the DEVELOPMENT url with sessionId as a query param', () => {
    expect(buildAchPullUrl({ sessionId: 'abc', environment: 'DEVELOPMENT' })).toBe('https://ach-pull-dev.transak.com/?sessionId=abc');
  });

  it('builds the STAGING url with sessionId as a query param', () => {
    expect(buildAchPullUrl({ sessionId: 'abc', environment: 'STAGING' })).toBe('https://ach-pull-stg.transak.com/?sessionId=abc');
  });

  it('builds the PRODUCTION url with sessionId as a query param', () => {
    expect(buildAchPullUrl({ sessionId: 'abc', environment: 'PRODUCTION' })).toBe('https://ach-pull.transak.com/?sessionId=abc');
  });

  it('encodes special characters in sessionId', () => {
    expect(buildAchPullUrl({ sessionId: 'a b/c?d', environment: 'STAGING' })).toBe('https://ach-pull-stg.transak.com/?sessionId=a+b%2Fc%3Fd');
  });

  it('throws when sessionId is empty', () => {
    expect(() => buildAchPullUrl({ sessionId: '', environment: 'STAGING' })).toThrow();
  });

  it('throws when environment is not one of the allowed values', () => {
    // @ts-expect-error — testing runtime validation of an invalid environment value
    expect(() => buildAchPullUrl({ sessionId: 'abc', environment: 'staging' })).toThrow();
  });
});
