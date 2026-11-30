import type { TranslatedRevolutPayEvent } from './translate';
import type { RevolutPayCallbacks } from './types';

export const dispatchRevolutPayEvent = (event: TranslatedRevolutPayEvent, callbacks: RevolutPayCallbacks): void => {
  switch (event.type) {
    case 'ready':
      callbacks.onReady?.();
      break;
    case 'click':
      callbacks.onClick?.();
      break;
    case 'success':
      callbacks.onSuccess?.(event.payload);
      break;
    case 'error':
      callbacks.onError?.(event.payload);
      break;
    default:
      break;
  }
};
