import { describe, it, expect, vi } from "vitest";

import { createStateMachine, SDK_STATE } from "./state-machine";
import type { ApplePayCallbacks } from "./apple-pay/types";

const buildCallbacks = () => {
  const callbacks: Required<ApplePayCallbacks> = {
    onReady: vi.fn(),
    onPaymentCaptured: vi.fn(),
    onClose: vi.fn(),
    onError: vi.fn(),
  };

  return callbacks;
};

describe("state machine", () => {
  it("starts in idle", () => {
    const machine = createStateMachine(() => ({}));

    expect(machine.getState()).toBe(SDK_STATE.IDLE);
  });

  it("transitions idle -> mounted -> ready and fires onReady once", () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: "mount" });
    expect(machine.getState()).toBe(SDK_STATE.MOUNTED);

    machine.apply({ type: "ready" });
    expect(machine.getState()).toBe(SDK_STATE.READY);
    expect(callbacks.onReady).toHaveBeenCalledTimes(1);
  });

  it("ignores ready before mount", () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: "ready" });
    expect(machine.getState()).toBe(SDK_STATE.IDLE);
    expect(callbacks.onReady).not.toHaveBeenCalled();
  });

  it("transitions ready -> captured and fires onPaymentCaptured with payload", () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: "mount" });
    machine.apply({ type: "ready" });
    machine.apply({ type: "captured", payload: { requestId: "req_123" } });

    expect(machine.getState()).toBe(SDK_STATE.CAPTURED);
    expect(callbacks.onPaymentCaptured).toHaveBeenCalledWith({
      requestId: "req_123",
    });
  });

  it("transitions ready -> closed and fires onClose", () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: "mount" });
    machine.apply({ type: "ready" });
    machine.apply({ type: "closed" });

    expect(machine.getState()).toBe(SDK_STATE.CLOSED);
    expect(callbacks.onClose).toHaveBeenCalledTimes(1);
  });

  it("transitions to errored from any non-terminal state and fires onError", () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: "mount" });
    machine.apply({
      type: "error",
      payload: { code: "IFRAME_LOAD_FAILED", message: "boom" },
    });

    expect(machine.getState()).toBe(SDK_STATE.ERRORED);
    expect(callbacks.onError).toHaveBeenCalledWith({
      code: "IFRAME_LOAD_FAILED",
      message: "boom",
    });
  });

  it("ignores transitions from terminal states", () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: "mount" });
    machine.apply({ type: "ready" });
    machine.apply({ type: "captured", payload: { requestId: "req_1" } });
    machine.apply({ type: "closed" });

    expect(machine.getState()).toBe(SDK_STATE.CAPTURED);
    expect(callbacks.onClose).not.toHaveBeenCalled();
  });

  it("unmount returns to idle without firing callbacks", () => {
    const callbacks = buildCallbacks();
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: "mount" });
    machine.apply({ type: "unmount" });

    expect(machine.getState()).toBe(SDK_STATE.IDLE);
    expect(callbacks.onReady).not.toHaveBeenCalled();
    expect(callbacks.onClose).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();
    expect(callbacks.onPaymentCaptured).not.toHaveBeenCalled();
  });

  it("reads callbacks lazily, so later-assigned callbacks still fire", () => {
    let callbacks: ApplePayCallbacks = {};
    const machine = createStateMachine(() => callbacks);

    machine.apply({ type: "mount" });
    const onReady = vi.fn();

    callbacks = { onReady };
    machine.apply({ type: "ready" });

    expect(onReady).toHaveBeenCalledTimes(1);
  });
});
