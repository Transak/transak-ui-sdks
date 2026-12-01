export const REVOLUT_PAY_EVENT = {
  READY: 'TRANSAK_REVOLUT_PAY_READY',
  SUCCESS: 'TRANSAK_REVOLUT_PAY_SUCCESS',
  ERROR: 'TRANSAK_REVOLUT_PAY_ERROR',
  CLICK: 'TRANSAK_REVOLUT_PAY_CLICK',
  OPEN_LINK: 'TRANSAK_REVOLUT_PAY_OPEN_LINK',
  RESUME: 'TRANSAK_REVOLUT_PAY_RESUME',
} as const;

export type RevolutPayEventId = (typeof REVOLUT_PAY_EVENT)[keyof typeof REVOLUT_PAY_EVENT];

export type RevolutPayMessage =
  | { event_id: typeof REVOLUT_PAY_EVENT.READY; data?: Record<string, unknown> }
  | { event_id: typeof REVOLUT_PAY_EVENT.CLICK; data?: Record<string, unknown> }
  | {
      event_id: typeof REVOLUT_PAY_EVENT.SUCCESS;
      data: { requestId: string };
    }
  | {
      event_id: typeof REVOLUT_PAY_EVENT.ERROR;
      data: { code: string; message?: string };
    };
