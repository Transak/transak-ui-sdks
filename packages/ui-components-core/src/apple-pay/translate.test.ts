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

  it('translates the click event', () => {
    expect(translateApplePayEvent({ event_id: APPLE_PAY_EVENT.CLICK })).toEqual({ type: 'click' });
  });

  it('translates a success event with a requestId', () => {
    expect(
      translateApplePayEvent({
        event_id: APPLE_PAY_EVENT.SUCCESS,
        data: { requestId: 'req_abc' },
      }),
    ).toEqual({ type: 'success', payload: { requestId: 'req_abc' } });
  });

  it('returns null when a success event is missing a requestId', () => {
    expect(
      translateApplePayEvent({
        event_id: APPLE_PAY_EVENT.SUCCESS,
        data: {},
      }),
    ).toBeNull();
  });

  it('passes a payment-error code through verbatim', () => {
    expect(
      translateApplePayEvent({
        event_id: APPLE_PAY_EVENT.ERROR,
        data: { code: 'PAYMENT_CAPTURE_FAILED' },
      }),
    ).toEqual({
      type: 'error',
      payload: { code: 'PAYMENT_CAPTURE_FAILED' },
    });
  });

  it('passes an arbitrary error code through unchanged', () => {
    const result = translateApplePayEvent({
      event_id: APPLE_PAY_EVENT.ERROR,
      data: { code: 'SOME_FUTURE_CODE_FROM_MFE' },
    });

    expect(result).toEqual({
      type: 'error',
      payload: { code: 'SOME_FUTURE_CODE_FROM_MFE' },
    });
  });

  it('falls back to an empty code when payment-error omits one', () => {
    const result = translateApplePayEvent({
      event_id: APPLE_PAY_EVENT.ERROR,
      data: {},
    });

    expect(result).toEqual({
      type: 'error',
      payload: { code: '' },
    });
  });
});
