import { describe, it, expect } from 'vitest';

import { CARD_EVENT } from './events';
import { translateCardEvent } from './translate';

describe('translateCardEvent', () => {
  it('returns null for non-object input', () => {
    expect(translateCardEvent(null)).toBeNull();
    expect(translateCardEvent('hello')).toBeNull();
    expect(translateCardEvent(42)).toBeNull();
  });

  it('returns null for objects with unknown event_id', () => {
    expect(translateCardEvent({ event_id: 'SOMETHING_ELSE' })).toBeNull();
  });

  it('does not translate submit because it is an outbound SDK event', () => {
    expect(translateCardEvent({ event_id: CARD_EVENT.SUBMIT })).toBeNull();
  });

  it('translates the ready event', () => {
    expect(translateCardEvent({ event_id: CARD_EVENT.READY })).toEqual({ type: 'ready' });
  });

  it('translates a change event with validity state', () => {
    expect(
      translateCardEvent({
        event_id: CARD_EVENT.CHANGE,
        data: { isValid: true },
      }),
    ).toEqual({
      type: 'change',
      payload: { isValid: true, errorCode: undefined },
    });
  });

  it('translates a change event with a known card error code', () => {
    expect(
      translateCardEvent({
        event_id: CARD_EVENT.CHANGE,
        data: { isValid: false, errorCode: 'BIN_BLOCKED' },
      }),
    ).toEqual({
      type: 'change',
      payload: { isValid: false, errorCode: 'BIN_BLOCKED' },
    });
  });

  it('ignores unknown change error codes without rejecting the change payload', () => {
    expect(
      translateCardEvent({
        event_id: CARD_EVENT.CHANGE,
        data: { isValid: false, errorCode: 'SOME_FUTURE_CODE' },
      }),
    ).toEqual({
      type: 'change',
      payload: { isValid: false, errorCode: undefined },
    });
  });

  it('returns null when a change event is missing isValid', () => {
    expect(
      translateCardEvent({
        event_id: CARD_EVENT.CHANGE,
        data: {},
      }),
    ).toBeNull();
  });

  it('translates a success event with a requestId', () => {
    expect(
      translateCardEvent({
        event_id: CARD_EVENT.SUCCESS,
        data: { requestId: 'req_abc' },
      }),
    ).toEqual({ type: 'success', payload: { requestId: 'req_abc' } });
  });

  it('returns null when a success event is missing a requestId', () => {
    expect(
      translateCardEvent({
        event_id: CARD_EVENT.SUCCESS,
        data: {},
      }),
    ).toBeNull();
  });

  it('passes a payment-error code through verbatim', () => {
    expect(
      translateCardEvent({
        event_id: CARD_EVENT.ERROR,
        data: { code: 'PAYMENT_CAPTURE_FAILED' },
      }),
    ).toEqual({
      type: 'error',
      payload: { code: 'PAYMENT_CAPTURE_FAILED' },
    });
  });

  it('passes an arbitrary error code through unchanged', () => {
    const result = translateCardEvent({
      event_id: CARD_EVENT.ERROR,
      data: { code: 'SOME_FUTURE_CODE_FROM_MFE' },
    });

    expect(result).toEqual({
      type: 'error',
      payload: { code: 'SOME_FUTURE_CODE_FROM_MFE' },
    });
  });

  it('falls back to an empty code when payment-error omits one', () => {
    const result = translateCardEvent({
      event_id: CARD_EVENT.ERROR,
      data: {},
    });

    expect(result).toEqual({
      type: 'error',
      payload: { code: '' },
    });
  });
});
