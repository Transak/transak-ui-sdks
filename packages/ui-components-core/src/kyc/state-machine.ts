import type { KycCallbacks, KycError, KycFlowState, KycStatus } from './types';

export const KYC_SDK_STATE = {
  IDLE: 'idle',
  MOUNTED: 'mounted',
  READY: 'ready',
  SUBMITTED: 'submitted',
  ERRORED: 'errored',
} as const;

export type KycSdkState = (typeof KYC_SDK_STATE)[keyof typeof KYC_SDK_STATE];

export type KycSdkTransition =
  | { type: 'mount' }
  | { type: 'ready' }
  | { type: 'state-change'; payload: KycFlowState }
  | { type: 'submitted'; payload: { kycStatus: KycStatus } }
  | { type: 'error'; payload: KycError }
  | { type: 'unmount' };

export type KycStateMachine = {
  getState: () => KycSdkState;
  apply: (transition: KycSdkTransition) => void;
};

const TERMINAL_STATES = new Set<KycSdkState>([KYC_SDK_STATE.SUBMITTED, KYC_SDK_STATE.ERRORED]);

const isTerminal = (state: KycSdkState) => TERMINAL_STATES.has(state);

const nextState = (current: KycSdkState, transition: KycSdkTransition): KycSdkState | null => {
  if (transition.type === 'unmount') return KYC_SDK_STATE.IDLE;

  if (isTerminal(current)) return null;

  switch (transition.type) {
    case 'mount':
      return current === KYC_SDK_STATE.IDLE ? KYC_SDK_STATE.MOUNTED : null;
    case 'ready':
      return current === KYC_SDK_STATE.MOUNTED ? KYC_SDK_STATE.READY : null;
    case 'state-change':
      return current === KYC_SDK_STATE.READY ? KYC_SDK_STATE.READY : null;
    case 'submitted':
      return current === KYC_SDK_STATE.READY ? KYC_SDK_STATE.SUBMITTED : null;
    case 'error':
      return KYC_SDK_STATE.ERRORED;
    default:
      return null;
  }
};

export const createKycStateMachine = (getCallbacks: () => KycCallbacks): KycStateMachine => {
  let state: KycSdkState = KYC_SDK_STATE.IDLE;

  const apply = (transition: KycSdkTransition) => {
    const target = nextState(state, transition);

    if (target === null) return;

    state = target;

    if (transition.type === 'unmount') return;

    const callbacks = getCallbacks();

    switch (transition.type) {
      case 'ready':
        callbacks.onReady?.();
        break;
      case 'state-change':
        callbacks.onStateChange?.(transition.payload);
        break;
      case 'submitted':
        callbacks.onSubmitted?.(transition.payload);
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
