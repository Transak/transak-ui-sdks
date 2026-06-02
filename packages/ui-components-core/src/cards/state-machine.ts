import type { CardCallbacks, CardChangePayload, CardError } from './types';

export const CARD_SDK_STATE = {
  IDLE: 'idle',
  MOUNTED: 'mounted',
  READY: 'ready',
  SUCCESS: 'success',
  ERRORED: 'errored',
} as const;

export type CardSdkState = (typeof CARD_SDK_STATE)[keyof typeof CARD_SDK_STATE];

export type CardSdkTransition =
  | { type: 'mount' }
  | { type: 'ready' }
  | { type: 'change'; payload: CardChangePayload }
  | { type: 'success'; payload: { requestId: string } }
  | { type: 'error'; payload: CardError }
  | { type: 'unmount' };

export type CardStateMachine = {
  getState: () => CardSdkState;
  apply: (transition: CardSdkTransition) => void;
};

const TERMINAL_STATES = new Set<CardSdkState>([CARD_SDK_STATE.SUCCESS, CARD_SDK_STATE.ERRORED]);

const isTerminal = (state: CardSdkState) => TERMINAL_STATES.has(state);

const nextState = (current: CardSdkState, transition: CardSdkTransition): CardSdkState | null => {
  if (transition.type === 'unmount') return CARD_SDK_STATE.IDLE;

  if (isTerminal(current)) return null;

  switch (transition.type) {
    case 'mount':
      return current === CARD_SDK_STATE.IDLE ? CARD_SDK_STATE.MOUNTED : null;
    case 'ready':
      return current === CARD_SDK_STATE.MOUNTED ? CARD_SDK_STATE.READY : null;
    case 'change':
      return current === CARD_SDK_STATE.READY ? CARD_SDK_STATE.READY : null;
    case 'success':
      return current === CARD_SDK_STATE.READY ? CARD_SDK_STATE.SUCCESS : null;
    case 'error':
      return CARD_SDK_STATE.ERRORED;
    default:
      return null;
  }
};

export const createCardStateMachine = (getCallbacks: () => CardCallbacks): CardStateMachine => {
  let state: CardSdkState = CARD_SDK_STATE.IDLE;

  const apply = (transition: CardSdkTransition) => {
    const target = nextState(state, transition);

    if (target === null) return;

    state = target;

    if (transition.type === 'unmount') return;

    const callbacks = getCallbacks();

    switch (transition.type) {
      case 'ready':
        callbacks.onReady?.();
        break;
      case 'change':
        callbacks.onChange?.(transition.payload);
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
