import { describe, it, expect } from 'vitest';

import { KYC_EVENT } from './events';
import { translateKycEvent } from './translate';

const FLOW_STATE = {
  canGoBack: false,
  canGoNext: true,
  isSubmitting: false,
};

describe('translateKycEvent', () => {
  it('returns null for non-object input', () => {
    expect(translateKycEvent(null)).toBeNull();
    expect(translateKycEvent('hello')).toBeNull();
    expect(translateKycEvent(42)).toBeNull();
  });

  it('returns null for objects with unknown event_id', () => {
    expect(translateKycEvent({ event_id: 'SOMETHING_ELSE' })).toBeNull();
  });

  it('does not translate next/back because they are inbound commands', () => {
    expect(translateKycEvent({ event_id: KYC_EVENT.NEXT })).toBeNull();
    expect(translateKycEvent({ event_id: KYC_EVENT.BACK })).toBeNull();
  });

  it('translates the ready event', () => {
    expect(translateKycEvent({ event_id: KYC_EVENT.READY })).toEqual({ type: 'ready' });
  });

  it('translates a state-change event with the flow state payload', () => {
    expect(translateKycEvent({ event_id: KYC_EVENT.STATE_CHANGE, data: FLOW_STATE })).toEqual({
      type: 'state-change',
      payload: FLOW_STATE,
    });
  });

  it('includes the optional name, hideNativeCta and ctaText fields when present', () => {
    expect(
      translateKycEvent({
        event_id: KYC_EVENT.STATE_CHANGE,
        data: { ...FLOW_STATE, hideNativeCta: true, name: 'Personal details', ctaText: 'Agree & continue' },
      }),
    ).toEqual({
      type: 'state-change',
      payload: { ...FLOW_STATE, hideNativeCta: true, name: 'Personal details', ctaText: 'Agree & continue' },
    });
  });

  it('drops optional fields with the wrong type without rejecting the state', () => {
    expect(
      translateKycEvent({
        event_id: KYC_EVENT.STATE_CHANGE,
        data: { ...FLOW_STATE, name: 42, hideNativeCta: 'nope', ctaText: 7 },
      }),
    ).toEqual({ type: 'state-change', payload: FLOW_STATE });
  });

  it('returns null when a state-change event is missing required fields', () => {
    expect(translateKycEvent({ event_id: KYC_EVENT.STATE_CHANGE, data: { canGoBack: true } })).toBeNull();
    expect(translateKycEvent({ event_id: KYC_EVENT.STATE_CHANGE, data: {} })).toBeNull();
  });

  it('translates a success event and defaults kycStatus to SUBMITTED', () => {
    expect(translateKycEvent({ event_id: KYC_EVENT.SUBMITTED, data: { kycStatus: 'SUBMITTED' } })).toEqual({
      type: 'submitted',
      payload: { kycStatus: 'SUBMITTED' },
    });
    expect(translateKycEvent({ event_id: KYC_EVENT.SUBMITTED, data: {} })).toEqual({
      type: 'submitted',
      payload: { kycStatus: 'SUBMITTED' },
    });
  });

  it('translates a success event with an APPROVED status', () => {
    expect(translateKycEvent({ event_id: KYC_EVENT.SUBMITTED, data: { kycStatus: 'APPROVED' } })).toEqual({
      type: 'submitted',
      payload: { kycStatus: 'APPROVED' },
    });
  });

  it('passes an error code through verbatim', () => {
    expect(translateKycEvent({ event_id: KYC_EVENT.ERROR, data: { code: 'STEP_SUBMIT_FAILED' } })).toEqual({
      type: 'error',
      payload: { code: 'STEP_SUBMIT_FAILED' },
    });
  });

  it('falls back to an empty code when an error omits one', () => {
    expect(translateKycEvent({ event_id: KYC_EVENT.ERROR, data: {} })).toEqual({
      type: 'error',
      payload: { code: '' },
    });
  });

  it('passes an error message through when present', () => {
    expect(translateKycEvent({ event_id: KYC_EVENT.ERROR, data: { code: 'STEP_SUBMIT_FAILED', message: 'Bad input' } })).toEqual({
      type: 'error',
      payload: { code: 'STEP_SUBMIT_FAILED', message: 'Bad input' },
    });
  });
});
