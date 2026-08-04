export const TRANSAK_INTERNAL_EVENT = {
  TRANSAK_ACH_PULL_REDIRECT_URL: 'TRANSAK_ACH_PULL_REDIRECT_URL',
} as const;

export const translateRedirectUrlEvent = (raw: unknown): string | null => {
  if (raw === null || typeof raw !== 'object') return null;

  const candidate = raw as { event_id?: unknown; data?: { redirectURL?: unknown } };

  if (candidate.event_id !== TRANSAK_INTERNAL_EVENT.TRANSAK_ACH_PULL_REDIRECT_URL) return null;

  const redirectURL = candidate.data?.redirectURL;

  if (typeof redirectURL !== 'string' || redirectURL.length === 0) return null;

  return redirectURL;
};
