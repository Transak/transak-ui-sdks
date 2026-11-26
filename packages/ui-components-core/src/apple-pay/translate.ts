import { APPLE_PAY_EVENT } from './events';
import type { ApplePayMessage } from './events';
import type { ApplePayError } from './types';

export type TranslatedApplePayEvent =
  | { type: 'ready' }
  | { type: 'click' }
  | { type: 'success'; payload: { requestId: string } }
  | { type: 'error'; payload: ApplePayError };

const isApplePayMessage = (value: unknown): value is ApplePayMessage => {
  if (value === null || typeof value !== 'object') return false;
  const candidate = value as { event_id?: unknown };

  if (typeof candidate.event_id !== 'string') return false;

  const knownIds: string[] = Object.values(APPLE_PAY_EVENT);

  return knownIds.includes(candidate.event_id);
};

export const translateApplePayEvent = (raw: unknown): TranslatedApplePayEvent | null => {
  if (!isApplePayMessage(raw)) return null;

  switch (raw.event_id) {
    case APPLE_PAY_EVENT.READY:
      return { type: 'ready' };

    case APPLE_PAY_EVENT.CLICK:
      return { type: 'click' };

    case APPLE_PAY_EVENT.SUCCESS: {
      const requestId = raw.data?.requestId;

      if (typeof requestId !== 'string' || requestId.length === 0) return null;

      return { type: 'success', payload: { requestId } };
    }

    case APPLE_PAY_EVENT.ERROR: {
      const code = typeof raw.data?.code === 'string' ? raw.data.code : '';

      return { type: 'error', payload: { code } };
    }

    default:
      return null;
  }
};
