import { KYC_EVENT } from './events';
import type { KycMessage } from './events';
import type { KycError, KycFlowState, KycStatus } from './types';

export type TranslatedKycEvent =
  | { type: 'ready' }
  | { type: 'state-change'; payload: KycFlowState }
  | { type: 'submitted'; payload: { kycStatus: KycStatus } }
  | { type: 'error'; payload: KycError };

const isKycMessage = (value: unknown): value is KycMessage => {
  if (value === null || typeof value !== 'object') return false;
  const candidate = value as { event_id?: unknown };

  if (typeof candidate.event_id !== 'string') return false;

  const knownOutboundIds: string[] = [KYC_EVENT.READY, KYC_EVENT.STATE_CHANGE, KYC_EVENT.SUBMITTED, KYC_EVENT.ERROR];

  return knownOutboundIds.includes(candidate.event_id);
};

const toFlowState = (data: unknown): KycFlowState | null => {
  if (data === null || typeof data !== 'object') return null;

  const candidate = data as Record<string, unknown>;
  const { canGoBack, canGoNext, isSubmitting, hideNativeCta, name, ctaText } = candidate;

  if (typeof canGoBack !== 'boolean' || typeof canGoNext !== 'boolean' || typeof isSubmitting !== 'boolean') {
    return null;
  }

  return {
    canGoBack,
    canGoNext,
    isSubmitting,
    ...(typeof hideNativeCta === 'boolean' ? { hideNativeCta } : {}),
    ...(typeof name === 'string' ? { name } : {}),
    ...(typeof ctaText === 'string' ? { ctaText } : {}),
  };
};

export const translateKycEvent = (raw: unknown): TranslatedKycEvent | null => {
  if (!isKycMessage(raw)) return null;

  switch (raw.event_id) {
    case KYC_EVENT.READY:
      return { type: 'ready' };

    case KYC_EVENT.STATE_CHANGE: {
      const payload = toFlowState(raw.data);

      if (payload === null) return null;

      return { type: 'state-change', payload };
    }

    case KYC_EVENT.SUBMITTED: {
      const kycStatus: KycStatus = raw.data?.kycStatus === 'APPROVED' ? 'APPROVED' : 'SUBMITTED';

      return { type: 'submitted', payload: { kycStatus } };
    }

    case KYC_EVENT.ERROR: {
      const code = typeof raw.data?.code === 'string' ? raw.data.code : '';
      const message = typeof raw.data?.message === 'string' ? raw.data.message : undefined;

      return { type: 'error', payload: { code, ...(message === undefined ? {} : { message }) } };
    }

    default:
      return null;
  }
};
