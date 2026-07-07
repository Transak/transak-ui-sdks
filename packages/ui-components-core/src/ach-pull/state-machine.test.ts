import { describe, it, expect, vi } from 'vitest';

import { ACH_PULL_SDK_STATE, createAchPullStateMachine } from './state-machine';
import type { AchPullCallbacks } from './types';

const buildCallbacks = () => {
  const callbacks: Required<AchPullCallbacks> = {
    onReady: vi.fn(),
    onSuccess: vi.fn(),
    onError: vi.fn(),
    onClose: vi.fn(),
  };

  return callbacks;
};

describe('ach-pull state machine', () => {
  it('starts in idle', () => {
    const machine = createAchPullStateMachine(() => ({}));

    expect(machine.getState()).toBe(ACH_PULL_SDK_STATE.IDLE);
  });

  it('transitions idle -> mounted -> ready and fires onReady once', () => {
    const callbacks = buildCallbacks();
    const machine = createAchPullStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    expect(machine.getState()).toBe(ACH_PULL_SDK_STATE.MOUNTED);

    machine.apply({ type: 'ready' });
    expect(machine.getState()).toBe(ACH_PULL_SDK_STATE.READY);
    expect(callbacks.onReady).toHaveBeenCalledTimes(1);
  });

  it('ignores closed before ready', () => {
    const callbacks = buildCallbacks();
    const machine = createAchPullStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'closed' });

    expect(machine.getState()).toBe(ACH_PULL_SDK_STATE.MOUNTED);
    expect(callbacks.onClose).not.toHaveBeenCalled();
  });

  it('keeps ready state and fires onClose when the widget is dismissed', () => {
    const callbacks = buildCallbacks();
    const machine = createAchPullStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'ready' });
    machine.apply({ type: 'closed' });

    expect(machine.getState()).toBe(ACH_PULL_SDK_STATE.READY);
    expect(callbacks.onClose).toHaveBeenCalledTimes(1);
  });

  it('transitions ready -> success and fires onSuccess with payload', () => {
    const callbacks = buildCallbacks();
    const machine = createAchPullStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'ready' });
    machine.apply({ type: 'success', payload: { requestId: 'req_123' } });

    expect(machine.getState()).toBe(ACH_PULL_SDK_STATE.SUCCESS);
    expect(callbacks.onSuccess).toHaveBeenCalledWith({
      requestId: 'req_123',
    });
  });

  it('transitions to errored from any non-terminal state and fires onError', () => {
    const callbacks = buildCallbacks();
    const machine = createAchPullStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({
      type: 'error',
      payload: { code: 'IFRAME_LOAD_FAILED' },
    });

    expect(machine.getState()).toBe(ACH_PULL_SDK_STATE.ERRORED);
    expect(callbacks.onError).toHaveBeenCalledWith({
      code: 'IFRAME_LOAD_FAILED',
    });
  });

  it('ignores transitions from terminal states', () => {
    const callbacks = buildCallbacks();
    const machine = createAchPullStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'ready' });
    machine.apply({ type: 'success', payload: { requestId: 'req_1' } });
    machine.apply({ type: 'closed' });
    machine.apply({ type: 'success', payload: { requestId: 'req_2' } });

    expect(machine.getState()).toBe(ACH_PULL_SDK_STATE.SUCCESS);
    expect(callbacks.onClose).not.toHaveBeenCalled();
    expect(callbacks.onSuccess).toHaveBeenCalledTimes(1);
    expect(callbacks.onSuccess).toHaveBeenCalledWith({ requestId: 'req_1' });
  });

  it('unmount returns to idle without firing callbacks', () => {
    const callbacks = buildCallbacks();
    const machine = createAchPullStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'unmount' });

    expect(machine.getState()).toBe(ACH_PULL_SDK_STATE.IDLE);
    expect(callbacks.onReady).not.toHaveBeenCalled();
    expect(callbacks.onClose).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();
    expect(callbacks.onSuccess).not.toHaveBeenCalled();
  });

  it('reads callbacks lazily, so later-assigned callbacks still fire', () => {
    let callbacks: AchPullCallbacks = {};
    const machine = createAchPullStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    const onReady = vi.fn();

    callbacks = { onReady };
    machine.apply({ type: 'ready' });

    expect(onReady).toHaveBeenCalledTimes(1);
  });
});
