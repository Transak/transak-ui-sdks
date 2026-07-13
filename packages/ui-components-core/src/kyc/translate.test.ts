import { describe, it, expect } from 'vitest';

import { KYC_EVENT } from './events';
import { translateKycEvent } from './translate';

const FLOW_STATE = {
  formId: 'personalDetails',
  step: 1,
  totalSteps: 3,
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

  it('includes the optional cta, heading and hideNativeCta fields when present', () => {
    expect(
      translateKycEvent({
        event_id: KYC_EVENT.STATE_CHANGE,
        data: { ...FLOW_STATE, primaryCtaLabel: 'Submit', hideNativeCta: true, heading: 'Personal details' },
      }),
    ).toEqual({
      type: 'state-change',
      payload: { ...FLOW_STATE, primaryCtaLabel: 'Submit', hideNativeCta: true, heading: 'Personal details' },
    });
  });

  it('drops optional fields with the wrong type without rejecting the state', () => {
    expect(
      translateKycEvent({
        event_id: KYC_EVENT.STATE_CHANGE,
        data: { ...FLOW_STATE, primaryCtaLabel: 42, heading: null },
      }),
    ).toEqual({ type: 'state-change', payload: FLOW_STATE });
  });

  it('returns null when a state-change event is missing required fields', () => {
    expect(translateKycEvent({ event_id: KYC_EVENT.STATE_CHANGE, data: { formId: 'x' } })).toBeNull();
    expect(translateKycEvent({ event_id: KYC_EVENT.STATE_CHANGE, data: {} })).toBeNull();
  });

  it('translates a success event and defaults kycStatus to SUBMITTED', () => {
    expect(translateKycEvent({ event_id: KYC_EVENT.SUCCESS, data: { kycStatus: 'SUBMITTED' } })).toEqual({
      type: 'success',
      payload: { kycStatus: 'SUBMITTED' },
    });
    expect(translateKycEvent({ event_id: KYC_EVENT.SUCCESS, data: {} })).toEqual({
      type: 'success',
      payload: { kycStatus: 'SUBMITTED' },
    });
  });

  it('translates a success event with an APPROVED status', () => {
    expect(translateKycEvent({ event_id: KYC_EVENT.SUCCESS, data: { kycStatus: 'APPROVED' } })).toEqual({
      type: 'success',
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
