import type { TranslatedApplePayEvent } from './translate';
import type { ApplePayCallbacks } from './types';

export const dispatchApplePayEvent = (event: TranslatedApplePayEvent, callbacks: ApplePayCallbacks): void => {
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
