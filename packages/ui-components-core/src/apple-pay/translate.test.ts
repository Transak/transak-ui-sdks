import { describe, it, expect } from 'vitest';

import { APPLE_PAY_EVENT } from './events';
import { translateApplePayEvent } from './translate';

describe('translateApplePayEvent', () => {
  it('returns null for non-object input', () => {
    expect(translateApplePayEvent(null)).toBeNull();
    expect(translateApplePayEvent('hello')).toBeNull();
    expect(translateApplePayEvent(42)).toBeNull();
  });

  it('returns null for objects with unknown event_id', () => {
    expect(translateApplePayEvent({ event_id: 'SOMETHING_ELSE' })).toBeNull();
  });

  it('translates the ready event', () => {
    expect(translateApplePayEvent({ event_id: APPLE_PAY_EVENT.READY })).toEqual({ type: 'ready' });
  });

  it('translates a payment-captured event with a requestId', () => {
    expect(
      translateApplePayEvent({
        event_id: APPLE_PAY_EVENT.PAYMENT_CAPTURED,
        data: { requestId: 'req_abc' },
      }),
    ).toEqual({ type: 'captured', payload: { requestId: 'req_abc' } });
  });

  it('returns null when payment-captured is missing a requestId', () => {
    expect(
      translateApplePayEvent({
        event_id: APPLE_PAY_EVENT.PAYMENT_CAPTURED,
        data: {},
      }),
    ).toBeNull();
  });

  it('passes a payment-error code through verbatim', () => {
    expect(
      translateApplePayEvent({
        event_id: APPLE_PAY_EVENT.PAYMENT_ERROR,
        data: { code: 'MERCHANT_VALIDATION_FAILED' },
      }),
    ).toEqual({
      type: 'error',
      payload: { code: 'MERCHANT_VALIDATION_FAILED' },
    });
  });

  it('passes an arbitrary error code through unchanged', () => {
    const result = translateApplePayEvent({
      event_id: APPLE_PAY_EVENT.PAYMENT_ERROR,
      data: { code: 'SOME_FUTURE_CODE_FROM_MFE' },
    });

    expect(result).toEqual({
      type: 'error',
      payload: { code: 'SOME_FUTURE_CODE_FROM_MFE' },
    });
  });

  it('falls back to an empty code when payment-error omits one', () => {
    const result = translateApplePayEvent({
      event_id: APPLE_PAY_EVENT.PAYMENT_ERROR,
      data: {},
    });

    expect(result).toEqual({
      type: 'error',
      payload: { code: '' },
    });
  });
});
