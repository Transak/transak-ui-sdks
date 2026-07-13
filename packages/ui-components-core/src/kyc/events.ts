export const KYC_EVENT = {
  READY: 'TRANSAK_KYC_READY',
  STATE_CHANGE: 'TRANSAK_KYC_STATE_CHANGE',
  SUCCESS: 'TRANSAK_KYC_SUCCESS',
  ERROR: 'TRANSAK_KYC_ERROR',
  NEXT: 'TRANSAK_KYC_NEXT',
  BACK: 'TRANSAK_KYC_BACK',
} as const;

export type KycEventId = (typeof KYC_EVENT)[keyof typeof KYC_EVENT];

export type KycMessage =
  | { event_id: typeof KYC_EVENT.READY; data?: Record<string, unknown> }
  | {
      event_id: typeof KYC_EVENT.STATE_CHANGE;
      data: {
        formId: string;
        step: number;
        totalSteps: number;
        canGoBack: boolean;
        canGoNext: boolean;
        isSubmitting: boolean;
        primaryCtaLabel?: string;
        hideNativeCta?: boolean;
        heading?: string;
      };
    }
  | {
      event_id: typeof KYC_EVENT.SUCCESS;
      data: { kycStatus: string };
    }
  | {
      event_id: typeof KYC_EVENT.ERROR;
      data: { code: string; message?: string };
    };
