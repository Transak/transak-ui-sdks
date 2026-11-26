export const GOOGLE_PAY_EVENT = {
  READY: 'TRANSAK_GOOGLE_PAY_READY',
  SUCCESS: 'TRANSAK_GOOGLE_PAY_SUCCESS',
  ERROR: 'TRANSAK_GOOGLE_PAY_ERROR',
  CLICK: 'TRANSAK_GOOGLE_PAY_CLICK',
} as const;

export type GooglePayEventId = (typeof GOOGLE_PAY_EVENT)[keyof typeof GOOGLE_PAY_EVENT];

export type GooglePayMessage =
  | { event_id: typeof GOOGLE_PAY_EVENT.READY; data?: Record<string, unknown> }
  | { event_id: typeof GOOGLE_PAY_EVENT.CLICK; data?: Record<string, unknown> }
  | {
      event_id: typeof GOOGLE_PAY_EVENT.SUCCESS;
      data: { requestId: string };
    }
  | {
      event_id: typeof GOOGLE_PAY_EVENT.ERROR;
      data: { code: string };
    };
