import { InternalEvents } from 'Constants/internal-events';

export function parseAchRedirectUrl(data: string): string | null {
  let parsed: unknown;

  try {
    parsed = JSON.parse(data);
  } catch {
    return null;
  }

  if (parsed === null || typeof parsed !== 'object') return null;

  const candidate = parsed as { event_id?: unknown; data?: { redirectURL?: unknown } };

  if (candidate.event_id !== InternalEvents.TRANSAK_ACH_PULL_REDIRECT_URL) return null;

  const redirectURL = candidate.data?.redirectURL;

  if (typeof redirectURL !== 'string' || redirectURL.length === 0) return null;

  return redirectURL;
}
