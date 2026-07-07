import { ACH_PULL_EVENT } from './events';
import type { AchPullMessage } from './events';
import type { AchPullError, AchPullSuccessPayload } from './types';

export type TranslatedAchPullEvent =
  | { type: 'ready' }
  | { type: 'success'; payload: AchPullSuccessPayload }
  | { type: 'error'; payload: AchPullError }
  | { type: 'closed' };

const isAchPullMessage = (value: unknown): value is AchPullMessage => {
  if (value === null || typeof value !== 'object') return false;
  const candidate = value as { event_id?: unknown };

  if (typeof candidate.event_id !== 'string') return false;

  const knownOutboundIds: string[] = [ACH_PULL_EVENT.READY, ACH_PULL_EVENT.SUCCESS, ACH_PULL_EVENT.ERROR, ACH_PULL_EVENT.CLOSED];

  return knownOutboundIds.includes(candidate.event_id);
};

export const translateAchPullEvent = (raw: unknown): TranslatedAchPullEvent | null => {
  if (!isAchPullMessage(raw)) return null;

  switch (raw.event_id) {
    case ACH_PULL_EVENT.READY:
      return { type: 'ready' };

    case ACH_PULL_EVENT.SUCCESS: {
      const requestId = raw.data?.requestId;

      if (typeof requestId !== 'string' || requestId.length === 0) return null;

      return { type: 'success', payload: { requestId } };
    }

    case ACH_PULL_EVENT.ERROR: {
      const code = typeof raw.data?.errorCode === 'string' ? raw.data.errorCode : '';

      return { type: 'error', payload: { code } };
    }

    case ACH_PULL_EVENT.CLOSED:
      return { type: 'closed' };

    default:
      return null;
  }
};
