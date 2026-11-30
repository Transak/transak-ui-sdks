export const APPLE_PAY_EVENT = {
  READY: 'TRANSAK_APPLE_PAY_READY',
  SUCCESS: 'TRANSAK_APPLE_PAY_SUCCESS',
  ERROR: 'TRANSAK_APPLE_PAY_ERROR',
  CLICK: 'TRANSAK_APPLE_PAY_CLICK',
} as const;

export type ApplePayEventId = (typeof APPLE_PAY_EVENT)[keyof typeof APPLE_PAY_EVENT];

export type ApplePayMessage =
  | { event_id: typeof APPLE_PAY_EVENT.READY; data?: Record<string, unknown> }
  | { event_id: typeof APPLE_PAY_EVENT.CLICK; data?: Record<string, unknown> }
  | {
      event_id: typeof APPLE_PAY_EVENT.SUCCESS;
      data: { requestId: string };
    }
  | {
      event_id: typeof APPLE_PAY_EVENT.ERROR;
      data: { code: string };
    };
