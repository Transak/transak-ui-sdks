import type { ApplePayCallbacks, ApplePayError } from "./apple-pay/types";

export const SDK_STATE = {
  IDLE: "idle",
  MOUNTED: "mounted",
  READY: "ready",
  CAPTURED: "captured",
  CLOSED: "closed",
  ERRORED: "errored",
} as const;

export type SdkState = (typeof SDK_STATE)[keyof typeof SDK_STATE];

export type SdkTransition =
  | { type: "mount" }
  | { type: "ready" }
  | { type: "captured"; payload: { requestId: string } }
  | { type: "closed" }
  | { type: "error"; payload: ApplePayError }
  | { type: "unmount" };

export type StateMachine = {
  getState: () => SdkState;
  apply: (transition: SdkTransition) => void;
};

const TERMINAL_STATES = new Set<SdkState>([
  SDK_STATE.CAPTURED,
  SDK_STATE.CLOSED,
  SDK_STATE.ERRORED,
]);

const isTerminal = (state: SdkState) => TERMINAL_STATES.has(state);

const nextState = (
  current: SdkState,
  transition: SdkTransition,
): SdkState | null => {
  if (isTerminal(current)) return null;

  switch (transition.type) {
    case "mount":
      return current === SDK_STATE.IDLE ? SDK_STATE.MOUNTED : null;
    case "ready":
      return current === SDK_STATE.MOUNTED ? SDK_STATE.READY : null;
    case "captured":
      return current === SDK_STATE.READY ? SDK_STATE.CAPTURED : null;
    case "closed":
      return current === SDK_STATE.READY ? SDK_STATE.CLOSED : null;
    case "error":
      return SDK_STATE.ERRORED;
    case "unmount":
      return SDK_STATE.IDLE;
    default:
      return null;
  }
};

export const createStateMachine = (
  getCallbacks: () => ApplePayCallbacks,
): StateMachine => {
  let state: SdkState = SDK_STATE.IDLE;

  const apply = (transition: SdkTransition) => {
    const target = nextState(state, transition);

    if (target === null) return;

    state = target;

    if (transition.type === "unmount") return;

    const callbacks = getCallbacks();

    switch (transition.type) {
      case "ready":
        callbacks.onReady?.();
        break;
      case "captured":
        callbacks.onPaymentCaptured?.(transition.payload);
        break;
      case "closed":
        callbacks.onClose?.();
        break;
      case "error":
        callbacks.onError?.(transition.payload);
        break;
      default:
        break;
    }
  };

  return {
    getState: () => state,
    apply,
  };
};
