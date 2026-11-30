import { CARD_EVENT } from './events';
import type { CardMessage } from './events';
import type { CardChangePayload, CardError } from './types';

export type TranslatedCardEvent =
  | { type: 'ready' }
  | { type: 'change'; payload: CardChangePayload }
  | { type: 'success'; payload: { requestId: string } }
  | { type: 'error'; payload: CardError };

const isCardMessage = (value: unknown): value is CardMessage => {
  if (value === null || typeof value !== 'object') return false;
  const candidate = value as { event_id?: unknown };

  if (typeof candidate.event_id !== 'string') return false;

  const knownOutboundIds: string[] = [CARD_EVENT.READY, CARD_EVENT.CHANGE, CARD_EVENT.SUCCESS, CARD_EVENT.ERROR];

  return knownOutboundIds.includes(candidate.event_id);
};

const isCardStateErrorCode = (value: unknown): value is CardChangePayload['errorCode'] => value === 'CARD_INVALID' || value === 'BIN_BLOCKED';

export const translateCardEvent = (raw: unknown): TranslatedCardEvent | null => {
  if (!isCardMessage(raw)) return null;

  switch (raw.event_id) {
    case CARD_EVENT.READY:
      return { type: 'ready' };

    case CARD_EVENT.CHANGE: {
      const isValid = raw.data?.isValid;

      if (typeof isValid !== 'boolean') return null;

      const errorCode = isCardStateErrorCode(raw.data?.errorCode) ? raw.data.errorCode : undefined;

      return { type: 'change', payload: { isValid, errorCode } };
    }

    case CARD_EVENT.SUCCESS: {
      const requestId = raw.data?.requestId;

      if (typeof requestId !== 'string' || requestId.length === 0) return null;

      return { type: 'success', payload: { requestId } };
    }

    case CARD_EVENT.ERROR: {
      const code = typeof raw.data?.code === 'string' ? raw.data.code : '';

      return { type: 'error', payload: { code } };
    }

    default:
      return null;
  }
};
