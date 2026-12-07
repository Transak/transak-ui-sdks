import { describe, expect, expectTypeOf, it } from 'vitest';

import { REVOLUT_PAY_ERROR_CODE } from './types';
import type { RevolutPayError, RevolutPayErrorCode } from './types';

describe('RevolutPayError', () => {
  it('keeps the known codes for autocomplete and accepts an unknown string', () => {
    const error: RevolutPayError = { code: 'SOME_NEW_CODE' };

    expectTypeOf(REVOLUT_PAY_ERROR_CODE.PAYMENT_DECLINED).toExtend<RevolutPayError['code']>();
    expectTypeOf<RevolutPayError['code']>().extract<RevolutPayErrorCode>().toEqualTypeOf<RevolutPayErrorCode>();
    expect(error.code).toBe('SOME_NEW_CODE');
  });
});
