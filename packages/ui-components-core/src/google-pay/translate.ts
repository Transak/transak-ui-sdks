import { GOOGLE_PAY_EVENT } from './events';
import type { GooglePayMessage } from './events';
import type { GooglePayError } from './types';

export type TranslatedGooglePayEvent =
  | { type: 'ready' }
  | { type: 'click' }
  | { type: 'success'; payload: { requestId: string } }
  | { type: 'error'; payload: GooglePayError };

const isGooglePayMessage = (value: unknown): value is GooglePayMessage => {
  if (value === null || typeof value !== 'object') return false;
  const candidate = value as { event_id?: unknown };

  if (typeof candidate.event_id !== 'string') return false;

  const knownIds: string[] = Object.values(GOOGLE_PAY_EVENT);

  return knownIds.includes(candidate.event_id);
};

export const translateGooglePayEvent = (raw: unknown): TranslatedGooglePayEvent | null => {
  if (!isGooglePayMessage(raw)) return null;

  switch (raw.event_id) {
    case GOOGLE_PAY_EVENT.READY:
      return { type: 'ready' };

    case GOOGLE_PAY_EVENT.CLICK:
      return { type: 'click' };

    case GOOGLE_PAY_EVENT.SUCCESS: {
      const requestId = raw.data?.requestId;

      if (typeof requestId !== 'string' || requestId.length === 0) return null;

      return { type: 'success', payload: { requestId } };
    }

    case GOOGLE_PAY_EVENT.ERROR: {
      const code = typeof raw.data?.code === 'string' ? raw.data.code : '';

      return { type: 'error', payload: { code } };
    }

    default:
      return null;
  }
};
