import { describe, it, expect } from 'vitest';

import { errorMessageOf, toSdkError } from './sdk-error';

describe('errorMessageOf', () => {
  it('returns the message of an Error', () => {
    expect(errorMessageOf(new Error('sessionId must be a non-empty string'))).toBe('sessionId must be a non-empty string');
  });

  it('returns undefined for anything that is not an Error', () => {
    expect(errorMessageOf('boom')).toBeUndefined();
    expect(errorMessageOf(null)).toBeUndefined();
  });
});

describe('toSdkError', () => {
  it('includes the message when given', () => {
    expect(toSdkError('INVALID_STATE', 'Already mounted')).toEqual({ code: 'INVALID_STATE', message: 'Already mounted' });
  });

  it('omits the message when not given', () => {
    expect(toSdkError('IFRAME_LOAD_FAILED')).toEqual({ code: 'IFRAME_LOAD_FAILED' });
  });
});
