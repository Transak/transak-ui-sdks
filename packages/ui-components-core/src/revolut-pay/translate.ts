import { REVOLUT_PAY_EVENT } from './events';
import type { RevolutPayMessage } from './events';
import type { RevolutPayError } from './types';

export type TranslatedRevolutPayEvent =
  | { type: 'ready' }
  | { type: 'click' }
  | { type: 'success'; payload: { requestId: string } }
  | { type: 'error'; payload: RevolutPayError };

const isRevolutPayMessage = (value: unknown): value is RevolutPayMessage => {
  if (value === null || typeof value !== 'object') return false;
  const candidate = value as { event_id?: unknown };

  if (typeof candidate.event_id !== 'string') return false;

  const knownIds: string[] = Object.values(REVOLUT_PAY_EVENT);

  return knownIds.includes(candidate.event_id);
};

export const translateRevolutPayEvent = (raw: unknown): TranslatedRevolutPayEvent | null => {
  if (!isRevolutPayMessage(raw)) return null;

  switch (raw.event_id) {
    case REVOLUT_PAY_EVENT.READY:
      return { type: 'ready' };

    case REVOLUT_PAY_EVENT.CLICK:
      return { type: 'click' };

    case REVOLUT_PAY_EVENT.SUCCESS: {
      const requestId = raw.data?.requestId;

      if (typeof requestId !== 'string' || requestId.length === 0) return null;

      return { type: 'success', payload: { requestId } };
    }

    case REVOLUT_PAY_EVENT.ERROR: {
      const code = typeof raw.data?.code === 'string' ? raw.data.code : '';
      const message = typeof raw.data?.message === 'string' ? raw.data.message : undefined;

      return { type: 'error', payload: { code, ...(message === undefined ? {} : { message }) } };
    }

    default:
      return null;
  }
};
