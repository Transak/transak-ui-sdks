import type { TranslatedGooglePayEvent } from './translate';
import type { GooglePayCallbacks } from './types';

export const dispatchGooglePayEvent = (event: TranslatedGooglePayEvent, callbacks: GooglePayCallbacks): void => {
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
