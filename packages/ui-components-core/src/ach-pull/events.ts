export const ACH_PULL_EVENT = {
  READY: 'TRANSAK_ACH_PULL_READY',
  SUCCESS: 'TRANSAK_ACH_PULL_BANK_LINKING_SUCCESS',
  ERROR: 'TRANSAK_ACH_PULL_BANK_LINKING_ERROR',
  CLOSED: 'TRANSAK_ACH_PULL_BANK_LINKING_CLOSED',
} as const;

export type AchPullEventId = (typeof ACH_PULL_EVENT)[keyof typeof ACH_PULL_EVENT];

export type AchPullMessage =
  | { event_id: typeof ACH_PULL_EVENT.READY; data?: Record<string, unknown> }
  | { event_id: typeof ACH_PULL_EVENT.SUCCESS; data: { requestId: string } }
  | { event_id: typeof ACH_PULL_EVENT.ERROR; data: { errorCode: string } }
  | { event_id: typeof ACH_PULL_EVENT.CLOSED; data?: Record<string, unknown> };
