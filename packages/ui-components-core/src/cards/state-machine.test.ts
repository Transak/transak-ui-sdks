import { describe, it, expect, vi } from 'vitest';

import { CARD_SDK_STATE, createCardStateMachine } from './state-machine';
import type { CardCallbacks } from './types';

const buildCallbacks = () => {
  const callbacks: Required<CardCallbacks> = {
    onReady: vi.fn(),
    onChange: vi.fn(),
    onSuccess: vi.fn(),
    onError: vi.fn(),
  };

  return callbacks;
};

describe('card state machine', () => {
  it('starts in idle', () => {
    const machine = createCardStateMachine(() => ({}));

    expect(machine.getState()).toBe(CARD_SDK_STATE.IDLE);
  });

  it('transitions idle -> mounted -> ready and fires onReady once', () => {
    const callbacks = buildCallbacks();
    const machine = createCardStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    expect(machine.getState()).toBe(CARD_SDK_STATE.MOUNTED);

    machine.apply({ type: 'ready' });
    expect(machine.getState()).toBe(CARD_SDK_STATE.READY);
    expect(callbacks.onReady).toHaveBeenCalledTimes(1);
  });

  it('ignores change before ready', () => {
    const callbacks = buildCallbacks();
    const machine = createCardStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'change', payload: { isValid: false, errorCode: 'CARD_INVALID' } });

    expect(machine.getState()).toBe(CARD_SDK_STATE.MOUNTED);
    expect(callbacks.onChange).not.toHaveBeenCalled();
  });

  it('keeps ready state and fires onChange when card validity changes', () => {
    const callbacks = buildCallbacks();
    const machine = createCardStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'ready' });
    machine.apply({ type: 'change', payload: { isValid: false, errorCode: 'BIN_BLOCKED' } });

    expect(machine.getState()).toBe(CARD_SDK_STATE.READY);
    expect(callbacks.onChange).toHaveBeenCalledWith({ isValid: false, errorCode: 'BIN_BLOCKED' });
  });

  it('transitions ready -> success and fires onSuccess with payload', () => {
    const callbacks = buildCallbacks();
    const machine = createCardStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'ready' });
    machine.apply({ type: 'success', payload: { requestId: 'req_123' } });

    expect(machine.getState()).toBe(CARD_SDK_STATE.SUCCESS);
    expect(callbacks.onSuccess).toHaveBeenCalledWith({
      requestId: 'req_123',
    });
  });

  it('transitions to errored from any non-terminal state and fires onError', () => {
    const callbacks = buildCallbacks();
    const machine = createCardStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({
      type: 'error',
      payload: { code: 'IFRAME_LOAD_FAILED' },
    });

    expect(machine.getState()).toBe(CARD_SDK_STATE.ERRORED);
    expect(callbacks.onError).toHaveBeenCalledWith({
      code: 'IFRAME_LOAD_FAILED',
    });
  });

  it('ignores transitions from terminal states', () => {
    const callbacks = buildCallbacks();
    const machine = createCardStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'ready' });
    machine.apply({ type: 'success', payload: { requestId: 'req_1' } });
    machine.apply({ type: 'change', payload: { isValid: true } });
    machine.apply({ type: 'success', payload: { requestId: 'req_2' } });

    expect(machine.getState()).toBe(CARD_SDK_STATE.SUCCESS);
    expect(callbacks.onChange).not.toHaveBeenCalled();
    expect(callbacks.onSuccess).toHaveBeenCalledTimes(1);
    expect(callbacks.onSuccess).toHaveBeenCalledWith({ requestId: 'req_1' });
  });

  it('unmount returns to idle without firing callbacks', () => {
    const callbacks = buildCallbacks();
    const machine = createCardStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    machine.apply({ type: 'unmount' });

    expect(machine.getState()).toBe(CARD_SDK_STATE.IDLE);
    expect(callbacks.onReady).not.toHaveBeenCalled();
    expect(callbacks.onChange).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();
    expect(callbacks.onSuccess).not.toHaveBeenCalled();
  });

  it('reads callbacks lazily, so later-assigned callbacks still fire', () => {
    let callbacks: CardCallbacks = {};
    const machine = createCardStateMachine(() => callbacks);

    machine.apply({ type: 'mount' });
    const onReady = vi.fn();

    callbacks = { onReady };
    machine.apply({ type: 'ready' });

    expect(onReady).toHaveBeenCalledTimes(1);
  });
});
