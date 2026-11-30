import { describe, it, expect } from 'vitest';

import { GOOGLE_PAY_EVENT } from './events';
import { translateGooglePayEvent } from './translate';

describe('translateGooglePayEvent', () => {
  it('returns null for non-object input', () => {
    expect(translateGooglePayEvent(null)).toBeNull();
    expect(translateGooglePayEvent('hello')).toBeNull();
    expect(translateGooglePayEvent(42)).toBeNull();
  });

  it('returns null for objects with unknown event_id', () => {
    expect(translateGooglePayEvent({ event_id: 'SOMETHING_ELSE' })).toBeNull();
  });

  it('translates the ready event', () => {
    expect(translateGooglePayEvent({ event_id: GOOGLE_PAY_EVENT.READY })).toEqual({ type: 'ready' });
  });

  it('translates the click event', () => {
    expect(translateGooglePayEvent({ event_id: GOOGLE_PAY_EVENT.CLICK })).toEqual({ type: 'click' });
  });

  it('translates a success event with a requestId', () => {
    expect(
      translateGooglePayEvent({
        event_id: GOOGLE_PAY_EVENT.SUCCESS,
        data: { requestId: 'req_abc' },
      }),
    ).toEqual({ type: 'success', payload: { requestId: 'req_abc' } });
  });

  it('returns null when a success event is missing a requestId', () => {
    expect(
      translateGooglePayEvent({
        event_id: GOOGLE_PAY_EVENT.SUCCESS,
        data: {},
      }),
    ).toBeNull();
  });

  it('passes a payment-error code through verbatim', () => {
    expect(
      translateGooglePayEvent({
        event_id: GOOGLE_PAY_EVENT.ERROR,
        data: { code: 'PAYMENT_CAPTURE_FAILED' },
      }),
    ).toEqual({
      type: 'error',
      payload: { code: 'PAYMENT_CAPTURE_FAILED' },
    });
  });

  it('passes an arbitrary error code through unchanged', () => {
    const result = translateGooglePayEvent({
      event_id: GOOGLE_PAY_EVENT.ERROR,
      data: { code: 'SOME_FUTURE_CODE_FROM_MFE' },
    });

    expect(result).toEqual({
      type: 'error',
      payload: { code: 'SOME_FUTURE_CODE_FROM_MFE' },
    });
  });

  it('falls back to an empty code when payment-error omits one', () => {
    const result = translateGooglePayEvent({
      event_id: GOOGLE_PAY_EVENT.ERROR,
      data: {},
    });

    expect(result).toEqual({
      type: 'error',
      payload: { code: '' },
    });
  });
});
