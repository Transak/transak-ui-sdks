import { describe, it, expect } from 'vitest';
import { TRANSAK_INTERNAL_EVENT, translateRedirectUrlEvent } from './redirect-url-event';

const REDIRECT_URL = 'transaktest://ach-pull-return';

describe('translateRedirectUrlEvent', () => {
  it('returns the redirect url for a well-formed event', () => {
    expect(translateRedirectUrlEvent({ event_id: TRANSAK_INTERNAL_EVENT.TRANSAK_ACH_PULL_REDIRECT_URL, data: { redirectURL: REDIRECT_URL } })).toBe(
      REDIRECT_URL,
    );
  });

  it('returns null for a different event id', () => {
    expect(translateRedirectUrlEvent({ event_id: 'TRANSAK_ACH_PULL_READY', data: { redirectURL: REDIRECT_URL } })).toBeNull();
  });

  it.each([
    ['null', null],
    ['a string', 'TRANSAK_ACH_PULL_REDIRECT_URL'],
    ['a missing data object', { event_id: TRANSAK_INTERNAL_EVENT.TRANSAK_ACH_PULL_REDIRECT_URL }],
    ['an empty redirect url', { event_id: TRANSAK_INTERNAL_EVENT.TRANSAK_ACH_PULL_REDIRECT_URL, data: { redirectURL: '' } }],
    ['a non-string redirect url', { event_id: TRANSAK_INTERNAL_EVENT.TRANSAK_ACH_PULL_REDIRECT_URL, data: { redirectURL: 42 } }],
  ])('returns null for %s', (_label, raw) => {
    expect(translateRedirectUrlEvent(raw)).toBeNull();
  });
});
