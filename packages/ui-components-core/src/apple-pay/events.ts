export const APPLE_PAY_EVENT = {
  READY: "TRANSAK_APPLE_PAY_READY",
  PAYMENT_CAPTURED: "TRANSAK_APPLE_PAY_PAYMENT_CAPTURED",
  PAYMENT_CLOSED: "TRANSAK_APPLE_PAY_PAYMENT_CLOSED",
  PAYMENT_ERROR: "TRANSAK_APPLE_PAY_PAYMENT_ERROR",
} as const;

export type ApplePayEventId =
  (typeof APPLE_PAY_EVENT)[keyof typeof APPLE_PAY_EVENT];

export type ApplePayMessage =
  | { event_id: typeof APPLE_PAY_EVENT.READY; data?: Record<string, unknown> }
  | {
      event_id: typeof APPLE_PAY_EVENT.PAYMENT_CAPTURED;
      data: { requestId: string };
    }
  | {
      event_id: typeof APPLE_PAY_EVENT.PAYMENT_CLOSED;
      data?: Record<string, unknown>;
    }
  | {
      event_id: typeof APPLE_PAY_EVENT.PAYMENT_ERROR;
      data: { code: string; message: string };
    };
