import type { TranslatedKycEvent } from './translate';
import type { KycCallbacks } from './types';

export const dispatchKycEvent = (event: TranslatedKycEvent, callbacks: KycCallbacks): void => {
  switch (event.type) {
    case 'ready':
      callbacks.onReady?.();
      break;
    case 'state-change':
      callbacks.onStateChange?.(event.payload);
      break;
    case 'submitted':
      callbacks.onSubmitted?.(event.payload);
      break;
    case 'error':
      callbacks.onError?.(event.payload);
      break;
    case 'dismiss':
      callbacks.onDismiss?.();
      break;
    default:
      break;
  }
};
