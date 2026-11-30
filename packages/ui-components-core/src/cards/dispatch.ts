import type { TranslatedCardEvent } from './translate';
import type { CardCallbacks } from './types';

export const dispatchCardEvent = (event: TranslatedCardEvent, callbacks: CardCallbacks): void => {
  switch (event.type) {
    case 'ready':
      callbacks.onReady?.();
      break;
    case 'change':
      callbacks.onChange?.(event.payload);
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
