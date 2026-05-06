import { describe, it, expect, vi } from 'vitest';

import { createStateMachine, SDK_STATE } from './state-machine';
import type { ApplePayCallbacks } from './apple-pay/types';

const buildCallbacks = () => {
  const callbacks: Required<ApplePayCallbacks> = {
    onReady: vi.fn(),
    onSuccess: vi.fn(),
    onError: vi.fn(),
  };

  return callbacks;
};

describe('state machine', () => {
  it('starts in idle', () => {
    const machine = createStateMachine(() => ({}));

    expect(machine.getState()).toBe(SDK_STATE.IDLE);
  });

  it('transitions idle -> mounted -> ready and fires onReady once', () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    expect(machine.getState()).toBe(SDK_STATE.MOUNTED);

    machine.apply({ type: 'ready' });
    expect(machine.getState()).toBe(SDK_STATE.READY);
    expect(callbacks.onReady).toHaveBeenCalledTimes(1);
  });

  it('ignores ready before mount', () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: 'ready' });
    expect(machine.getState()).toBe(SDK_STATE.IDLE);
    expect(callbacks.onReady).not.toHaveBeenCalled();
  });

  it('transitions ready -> success and fires onSuccess with payload', () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'ready' });
    machine.apply({ type: 'success', payload: { requestId: 'req_123' } });

    expect(machine.getState()).toBe(SDK_STATE.SUCCESS);
    expect(callbacks.onSuccess).toHaveBeenCalledWith({
      requestId: 'req_123',
    });
  });

  it('transitions to errored from any non-terminal state and fires onError', () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({
      type: 'error',
      payload: { code: 'IFRAME_LOAD_FAILED' },
    });

    expect(machine.getState()).toBe(SDK_STATE.ERRORED);
    expect(callbacks.onError).toHaveBeenCalledWith({
      code: 'IFRAME_LOAD_FAILED',
    });
  });

  it('ignores transitions from terminal states', () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'ready' });
    machine.apply({ type: 'success', payload: { requestId: 'req_1' } });
    machine.apply({ type: 'success', payload: { requestId: 'req_2' } });

    expect(machine.getState()).toBe(SDK_STATE.SUCCESS);
    expect(callbacks.onSuccess).toHaveBeenCalledTimes(1);
    expect(callbacks.onSuccess).toHaveBeenCalledWith({ requestId: 'req_1' });
  });

  it('unmount returns to idle without firing callbacks', () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'unmount' });

    expect(machine.getState()).toBe(SDK_STATE.IDLE);
    expect(callbacks.onReady).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();
    expect(callbacks.onSuccess).not.toHaveBeenCalled();
  });

  it('unmounts from success back to idle and allows a fresh mount cycle', () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'ready' });
    machine.apply({ type: 'success', payload: { requestId: 'req_1' } });
    expect(machine.getState()).toBe(SDK_STATE.SUCCESS);

    machine.apply({ type: 'unmount' });
    expect(machine.getState()).toBe(SDK_STATE.IDLE);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'ready' });
    machine.apply({ type: 'success', payload: { requestId: 'req_2' } });

    expect(machine.getState()).toBe(SDK_STATE.SUCCESS);
    expect(callbacks.onSuccess).toHaveBeenCalledTimes(2);
    expect(callbacks.onSuccess).toHaveBeenNthCalledWith(2, { requestId: 'req_2' });
  });

  it('unmounts from errored back to idle and allows a fresh mount cycle', () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'error', payload: { code: 'IFRAME_LOAD_FAILED' } });
    expect(machine.getState()).toBe(SDK_STATE.ERRORED);

    machine.apply({ type: 'unmount' });
    expect(machine.getState()).toBe(SDK_STATE.IDLE);

    machine.apply({ type: 'mount' });
    expect(machine.getState()).toBe(SDK_STATE.MOUNTED);
  });

  it('reads callbacks lazily, so later-assigned callbacks still fire', () => {
    let callbacks: ApplePayCallbacks = {};
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    const onReady = vi.fn();

    callbacks = { onReady };
    machine.apply({ type: 'ready' });

    expect(onReady).toHaveBeenCalledTimes(1);
  });
});
