export const CARD_EVENT = {
  READY: 'TRANSAK_CARD_READY',
  CHANGE: 'TRANSAK_CARD_CHANGE',
  SUCCESS: 'TRANSAK_CARD_SUCCESS',
  ERROR: 'TRANSAK_CARD_ERROR',
  SUBMIT: 'TRANSAK_CARD_SUBMIT',
} as const;

export type CardEventId = (typeof CARD_EVENT)[keyof typeof CARD_EVENT];

export type CardMessage =
  | { event_id: typeof CARD_EVENT.READY; data?: Record<string, unknown> }
  | {
      event_id: typeof CARD_EVENT.CHANGE;
      data: { isValid: boolean; errorCode?: string };
    }
  | {
      event_id: typeof CARD_EVENT.SUCCESS;
      data: { requestId: string };
    }
  | {
      event_id: typeof CARD_EVENT.ERROR;
      data: { code: string };
    };
