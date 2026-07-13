import { describe, it, expect, vi } from 'vitest';

import { KYC_SDK_STATE, createKycStateMachine } from './state-machine';
import type { KycCallbacks, KycFlowState } from './types';

const FLOW_STATE: KycFlowState = {
  formId: 'address',
  step: 2,
  totalSteps: 3,
  canGoBack: true,
  canGoNext: true,
  isSubmitting: false,
};

const buildCallbacks = () => {
  const callbacks: Required<KycCallbacks> = {
    onReady: vi.fn(),
    onStateChange: vi.fn(),
    onSuccess: vi.fn(),
    onError: vi.fn(),
  };

  return callbacks;
};

describe('kyc state machine', () => {
  it('starts in idle', () => {
    const machine = createKycStateMachine(() => ({}));

    expect(machine.getState()).toBe(KYC_SDK_STATE.IDLE);
  });

  it('transitions idle -> mounted -> ready and fires onReady once', () => {
    const callbacks = buildCallbacks();
    const machine = createKycStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    expect(machine.getState()).toBe(KYC_SDK_STATE.MOUNTED);

    machine.apply({ type: 'ready' });
    expect(machine.getState()).toBe(KYC_SDK_STATE.READY);
    expect(callbacks.onReady).toHaveBeenCalledTimes(1);
  });

  it('ignores state-change before ready', () => {
    const callbacks = buildCallbacks();
    const machine = createKycStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'state-change', payload: FLOW_STATE });

    expect(machine.getState()).toBe(KYC_SDK_STATE.MOUNTED);
    expect(callbacks.onStateChange).not.toHaveBeenCalled();
  });

  it('keeps ready state and fires onStateChange as the flow advances', () => {
    const callbacks = buildCallbacks();
    const machine = createKycStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'ready' });
    machine.apply({ type: 'state-change', payload: FLOW_STATE });

    expect(machine.getState()).toBe(KYC_SDK_STATE.READY);
    expect(callbacks.onStateChange).toHaveBeenCalledWith(FLOW_STATE);
  });

  it('transitions ready -> success and fires onSuccess with payload', () => {
    const callbacks = buildCallbacks();
    const machine = createKycStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'ready' });
    machine.apply({ type: 'success', payload: { kycStatus: 'SUBMITTED' } });

    expect(machine.getState()).toBe(KYC_SDK_STATE.SUCCESS);
    expect(callbacks.onSuccess).toHaveBeenCalledWith({ kycStatus: 'SUBMITTED' });
  });

  it('transitions to errored from any non-terminal state and fires onError', () => {
    const callbacks = buildCallbacks();
    const machine = createKycStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'error', payload: { code: 'IFRAME_LOAD_FAILED' } });

    expect(machine.getState()).toBe(KYC_SDK_STATE.ERRORED);
    expect(callbacks.onError).toHaveBeenCalledWith({ code: 'IFRAME_LOAD_FAILED' });
  });

  it('ignores transitions from terminal states', () => {
    const callbacks = buildCallbacks();
    const machine = createKycStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'ready' });
    machine.apply({ type: 'success', payload: { kycStatus: 'SUBMITTED' } });
    machine.apply({ type: 'state-change', payload: FLOW_STATE });
    machine.apply({ type: 'success', payload: { kycStatus: 'APPROVED' } });

    expect(machine.getState()).toBe(KYC_SDK_STATE.SUCCESS);
    expect(callbacks.onStateChange).not.toHaveBeenCalled();
    expect(callbacks.onSuccess).toHaveBeenCalledTimes(1);
    expect(callbacks.onSuccess).toHaveBeenCalledWith({ kycStatus: 'SUBMITTED' });
  });

  it('unmount returns to idle without firing callbacks', () => {
    const callbacks = buildCallbacks();
    const machine = createKycStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'unmount' });

    expect(machine.getState()).toBe(KYC_SDK_STATE.IDLE);
    expect(callbacks.onReady).not.toHaveBeenCalled();
    expect(callbacks.onStateChange).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();
    expect(callbacks.onSuccess).not.toHaveBeenCalled();
  });

  it('reads callbacks lazily, so later-assigned callbacks still fire', () => {
    let callbacks: KycCallbacks = {};
    const machine = createKycStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    const onReady = vi.fn();

    callbacks = { onReady };
    machine.apply({ type: 'ready' });

    expect(onReady).toHaveBeenCalledTimes(1);
  });
});
