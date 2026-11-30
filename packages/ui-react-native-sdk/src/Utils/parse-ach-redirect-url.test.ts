import { describe, expect, it } from 'vitest';
import { InternalEvents } from 'Constants/internal-events';
import { parseAchRedirectUrl } from './parse-ach-redirect-url';

const achMessage = (data: unknown) => JSON.stringify({ event_id: InternalEvents.TRANSAK_ACH_PULL_REDIRECT_URL, data });

describe('parseAchRedirectUrl', () => {
  it('returns the redirect URL of an ACH pull redirect event', () => {
    expect(parseAchRedirectUrl(achMessage({ redirectURL: 'https://global.transak.com/ach' }))).toBe('https://global.transak.com/ach');
  });

  it.each([
    ['invalid JSON', 'not json'],
    ['null', 'null'],
    ['a primitive', '1'],
    ['another event', JSON.stringify({ event_id: 'TRANSAK_ORDER_CREATED', data: { redirectURL: 'https://global.transak.com' } })],
    ['a missing data object', JSON.stringify({ event_id: InternalEvents.TRANSAK_ACH_PULL_REDIRECT_URL })],
    ['an empty redirect URL', achMessage({ redirectURL: '' })],
    ['a non-string redirect URL', achMessage({ redirectURL: 1 })],
  ])('returns null for %s', (_, data) => {
    expect(parseAchRedirectUrl(data)).toBeNull();
  });
});
