import type { AchPullCallbacks, AchPullError, AchPullSuccessPayload } from './types';

export const ACH_PULL_SDK_STATE = {
  IDLE: 'idle',
  MOUNTED: 'mounted',
  READY: 'ready',
  SUCCESS: 'success',
  ERRORED: 'errored',
} as const;

export type AchPullSdkState = (typeof ACH_PULL_SDK_STATE)[keyof typeof ACH_PULL_SDK_STATE];

export type AchPullSdkTransition =
  | { type: 'mount' }
  | { type: 'ready' }
  | { type: 'success'; payload: AchPullSuccessPayload }
  | { type: 'error'; payload: AchPullError }
  | { type: 'closed' }
  | { type: 'unmount' };

export type AchPullStateMachine = {
  getState: () => AchPullSdkState;
  apply: (transition: AchPullSdkTransition) => void;
};

const TERMINAL_STATES = new Set<AchPullSdkState>([ACH_PULL_SDK_STATE.SUCCESS, ACH_PULL_SDK_STATE.ERRORED]);

const isTerminal = (state: AchPullSdkState) => TERMINAL_STATES.has(state);

const nextState = (current: AchPullSdkState, transition: AchPullSdkTransition): AchPullSdkState | null => {
  if (transition.type === 'unmount') return ACH_PULL_SDK_STATE.IDLE;

  if (isTerminal(current)) return null;

  switch (transition.type) {
    case 'mount':
      return current === ACH_PULL_SDK_STATE.IDLE ? ACH_PULL_SDK_STATE.MOUNTED : null;
    case 'ready':
      return current === ACH_PULL_SDK_STATE.MOUNTED ? ACH_PULL_SDK_STATE.READY : null;
    case 'closed':
      return current === ACH_PULL_SDK_STATE.READY ? ACH_PULL_SDK_STATE.READY : null;
    case 'success':
      return current === ACH_PULL_SDK_STATE.READY ? ACH_PULL_SDK_STATE.SUCCESS : null;
    case 'error':
      return ACH_PULL_SDK_STATE.ERRORED;
    default:
      return null;
  }
};

export const createAchPullStateMachine = (getCallbacks: () => AchPullCallbacks): AchPullStateMachine => {
  let state: AchPullSdkState = ACH_PULL_SDK_STATE.IDLE;

  const apply = (transition: AchPullSdkTransition) => {
    const target = nextState(state, transition);

    if (target === null) return;

    state = target;

    if (transition.type === 'unmount') return;

    const callbacks = getCallbacks();

    switch (transition.type) {
      case 'ready':
        callbacks.onReady?.();
        break;
      case 'closed':
        callbacks.onClose?.();
        break;
      case 'success':
        callbacks.onSuccess?.(transition.payload);
        break;
      case 'error':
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
