import { describe, it, expect } from 'vitest';

import { ACH_PULL_EVENT } from './events';
import { translateAchPullEvent } from './translate';

describe('translateAchPullEvent', () => {
  it('returns null for non-object input', () => {
    expect(translateAchPullEvent(null)).toBeNull();
    expect(translateAchPullEvent('hello')).toBeNull();
    expect(translateAchPullEvent(42)).toBeNull();
  });

  it('returns null for objects with unknown event_id', () => {
    expect(translateAchPullEvent({ event_id: 'SOMETHING_ELSE' })).toBeNull();
  });

  it('translates the ready event', () => {
    expect(translateAchPullEvent({ event_id: ACH_PULL_EVENT.READY })).toEqual({ type: 'ready' });
  });

  it('translates the closed event', () => {
    expect(translateAchPullEvent({ event_id: ACH_PULL_EVENT.CLOSED })).toEqual({ type: 'closed' });
  });

  it('translates a success event with a requestId', () => {
    expect(
      translateAchPullEvent({
        event_id: ACH_PULL_EVENT.SUCCESS,
        data: { requestId: 'req_abc' },
      }),
    ).toEqual({ type: 'success', payload: { requestId: 'req_abc' } });
  });

  it('returns null when a success event is missing a requestId', () => {
    expect(
      translateAchPullEvent({
        event_id: ACH_PULL_EVENT.SUCCESS,
        data: {},
      }),
    ).toBeNull();
  });

  it('translates an error event, renaming the wire errorCode to code', () => {
    expect(
      translateAchPullEvent({
        event_id: ACH_PULL_EVENT.ERROR,
        data: { errorCode: 'BANK_LINKING_FAILED' },
      }),
    ).toEqual({
      type: 'error',
      payload: { code: 'BANK_LINKING_FAILED' },
    });
  });

  it('falls back to an empty code when the error event omits errorCode', () => {
    expect(
      translateAchPullEvent({
        event_id: ACH_PULL_EVENT.ERROR,
        data: {},
      }),
    ).toEqual({
      type: 'error',
      payload: { code: '' },
    });
  });
});
