export const KYC_EVENT = {
  READY: 'TRANSAK_KYC_READY',
  STATE_CHANGE: 'TRANSAK_KYC_STATE_CHANGE',
  SUBMITTED: 'TRANSAK_KYC_SUBMITTED',
  ERROR: 'TRANSAK_KYC_ERROR',
  DISMISS: 'TRANSAK_KYC_DISMISS',
  NEXT: 'TRANSAK_KYC_NEXT',
  BACK: 'TRANSAK_KYC_BACK',
} as const;

export type KycEventId = (typeof KYC_EVENT)[keyof typeof KYC_EVENT];

export type KycMessage =
  | { event_id: typeof KYC_EVENT.READY; data?: Record<string, unknown> }
  | {
      event_id: typeof KYC_EVENT.STATE_CHANGE;
      data: {
        canGoBack: boolean;
        canGoNext: boolean;
        isSubmitting: boolean;
        name: string;
        ctaText: string | null;
      };
    }
  | {
      event_id: typeof KYC_EVENT.SUBMITTED;
      data: { kycStatus: string };
    }
  | {
      event_id: typeof KYC_EVENT.ERROR;
      data: { code: string; message?: string };
    }
  | { event_id: typeof KYC_EVENT.DISMISS; data?: Record<string, unknown> };
