import { describe, it, expect } from 'vitest';

import { REVOLUT_PAY_EVENT } from './events';
import { translateRevolutPayEvent } from './translate';

describe('translateRevolutPayEvent', () => {
  it('returns null for non-object input', () => {
    expect(translateRevolutPayEvent(null)).toBeNull();
    expect(translateRevolutPayEvent('hello')).toBeNull();
    expect(translateRevolutPayEvent(42)).toBeNull();
  });

  it('returns null for objects without a string event_id', () => {
    expect(translateRevolutPayEvent({ event_id: 7 })).toBeNull();
  });

  it('returns null for objects with unknown event_id', () => {
    expect(translateRevolutPayEvent({ event_id: 'SOMETHING_ELSE' })).toBeNull();
  });

  it('translates the ready event', () => {
    expect(translateRevolutPayEvent({ event_id: REVOLUT_PAY_EVENT.READY })).toEqual({ type: 'ready' });
  });

  it('translates the click event', () => {
    expect(translateRevolutPayEvent({ event_id: REVOLUT_PAY_EVENT.CLICK })).toEqual({ type: 'click' });
  });

  it('translates a success event with a requestId', () => {
    expect(
      translateRevolutPayEvent({
        event_id: REVOLUT_PAY_EVENT.SUCCESS,
        data: { requestId: 'req_abc' },
      }),
    ).toEqual({ type: 'success', payload: { requestId: 'req_abc' } });
  });

  it('returns null when a success event is missing a requestId', () => {
    expect(
      translateRevolutPayEvent({
        event_id: REVOLUT_PAY_EVENT.SUCCESS,
        data: {},
      }),
    ).toBeNull();
  });

  it('passes an error code and message through verbatim', () => {
    expect(
      translateRevolutPayEvent({
        event_id: REVOLUT_PAY_EVENT.ERROR,
        data: { code: 'PAYMENT_CAPTURE_FAILED', message: 'Payment declined' },
      }),
    ).toEqual({
      type: 'error',
      payload: { code: 'PAYMENT_CAPTURE_FAILED', message: 'Payment declined' },
    });
  });

  it('passes an arbitrary error code through unchanged', () => {
    expect(
      translateRevolutPayEvent({
        event_id: REVOLUT_PAY_EVENT.ERROR,
        data: { code: 'SOME_FUTURE_CODE_FROM_MFE' },
      }),
    ).toEqual({
      type: 'error',
      payload: { code: 'SOME_FUTURE_CODE_FROM_MFE' },
    });
  });

  it('falls back to an empty code when an error omits one', () => {
    expect(
      translateRevolutPayEvent({
        event_id: REVOLUT_PAY_EVENT.ERROR,
        data: {},
      }),
    ).toEqual({
      type: 'error',
      payload: { code: '' },
    });
  });
});
