import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { CARD_EVENT } from '@transak/ui-components-core';

import { createTransakCard } from './createTransakCard';

const SESSION = { sessionId: 'abc', environment: 'STAGING' } as const;
const UI_MODULE_URL = 'https://card-stg.transak.com/?sessionId=abc';
const UI_MODULE_ORIGIN = 'https://card-stg.transak.com';

const createContainer = (id: string) => {
  const el = document.createElement('div');

  el.id = id;
  document.body.appendChild(el);

  return el;
};

const postMfeMessage = (iframe: HTMLIFrameElement | null, data: unknown, overrides: { origin?: string; source?: Window | null } = {}) => {
  const event = new MessageEvent('message', {
    data,
    origin: overrides.origin ?? UI_MODULE_ORIGIN,
    source: overrides.source ?? iframe?.contentWindow,
  });

  window.dispatchEvent(event);
};

const getMountedIframe = () => document.querySelector<HTMLIFrameElement>('iframe[data-transak-ui-module="card"]');

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('createTransakCard', () => {
  it('inserts an iframe with the session url and allow=payment attribute', async () => {
    createContainer('slot');
    const card = createTransakCard({
      ...SESSION,
    });

    await card.mount('slot');

    const iframe = getMountedIframe();

    expect(iframe).not.toBeNull();
    expect(iframe?.src).toBe(UI_MODULE_URL);
    expect(iframe?.getAttribute('allow')).toBe('payment');
    expect(iframe?.getAttribute('title')).toBe('Card');
    expect(iframe?.parentElement?.id).toBe('slot');
  });

  it('fires onError with INVALID_OPTIONS when the container is missing', async () => {
    const onError = vi.fn();
    const card = createTransakCard({
      ...SESSION,
      onError,
    });

    await card.mount('not-there');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS' });
    expect(getMountedIframe()).toBeNull();
  });

  it('fires onError with INVALID_OPTIONS when sessionId is empty', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const card = createTransakCard({
      sessionId: '',
      environment: 'STAGING',
      onError,
    });

    await card.mount('slot');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS' });
  });

  it('fires onError with INVALID_OPTIONS when environment is invalid', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const card = createTransakCard({
      sessionId: 'abc',
      // @ts-expect-error — testing runtime validation of an invalid environment value
      environment: 'staging',
      onError,
    });

    await card.mount('slot');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS' });
  });

  it('fires onReady when the MFE emits the ready event', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const card = createTransakCard({
      ...SESSION,
      onReady,
    });

    await card.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: CARD_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onChange with card validity state', async () => {
    createContainer('slot');
    const onChange = vi.fn();
    const card = createTransakCard({
      ...SESSION,
      onChange,
    });

    await card.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: CARD_EVENT.READY });
    postMfeMessage(iframe, {
      event_id: CARD_EVENT.CHANGE,
      data: { isValid: false, errorCode: 'BIN_BLOCKED' },
    });

    expect(onChange).toHaveBeenCalledWith({ isValid: false, errorCode: 'BIN_BLOCKED' });
  });

  it('fires onSuccess with requestId', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onSuccess = vi.fn();
    const card = createTransakCard({
      ...SESSION,
      onReady,
      onSuccess,
    });

    await card.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: CARD_EVENT.READY });
    postMfeMessage(iframe, {
      event_id: CARD_EVENT.SUCCESS,
      data: { requestId: 'req_42' },
    });

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req_42' });
  });

  it('ignores messages from a different origin', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const card = createTransakCard({
      ...SESSION,
      onReady,
    });

    await card.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: CARD_EVENT.READY }, { origin: 'https://evil.example.com' });

    expect(onReady).not.toHaveBeenCalled();
  });

  it('ignores messages whose source is not the mounted iframe', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const card = createTransakCard({
      ...SESSION,
      onReady,
    });

    await card.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: CARD_EVENT.READY }, { source: window });

    expect(onReady).not.toHaveBeenCalled();
  });

  it('unmount removes the iframe and stops listening', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const card = createTransakCard({
      ...SESSION,
      onReady,
    });

    await card.mount('slot');
    const iframe = getMountedIframe();

    card.unmount();
    postMfeMessage(iframe, { event_id: CARD_EVENT.READY });

    expect(getMountedIframe()).toBeNull();
    expect(onReady).not.toHaveBeenCalled();
  });

  it('routes error events through onError', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onError = vi.fn();
    const card = createTransakCard({
      ...SESSION,
      onReady,
      onError,
    });

    await card.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: CARD_EVENT.READY });
    postMfeMessage(iframe, {
      event_id: CARD_EVENT.ERROR,
      data: { code: 'PAYMENT_CAPTURE_FAILED' },
    });

    expect(onError).toHaveBeenCalledWith({ code: 'PAYMENT_CAPTURE_FAILED' });
  });

  it('fires onError with IFRAME_LOAD_FAILED when ready is not received', async () => {
    vi.useFakeTimers();
    createContainer('slot');
    const onError = vi.fn();
    const card = createTransakCard({
      ...SESSION,
      onError,
    });

    await card.mount('slot');
    vi.advanceTimersByTime(10_000);

    expect(onError).toHaveBeenCalledWith({ code: 'IFRAME_LOAD_FAILED' });
  });

  it('posts the submit event to the card iframe after ready', async () => {
    createContainer('slot');
    const card = createTransakCard({
      ...SESSION,
    });

    await card.mount('slot');
    const iframe = getMountedIframe();

    if (!iframe?.contentWindow) throw new Error('Expected card iframe to be mounted');

    const postMessageSpy = vi.fn();

    Object.defineProperty(iframe.contentWindow, 'postMessage', {
      configurable: true,
      value: postMessageSpy,
    });

    postMfeMessage(iframe, { event_id: CARD_EVENT.READY });
    card.submit();

    expect(postMessageSpy).toHaveBeenCalledWith({ event_id: CARD_EVENT.SUBMIT }, UI_MODULE_ORIGIN);
  });

  it('fires onError with INVALID_STATE when submit is called before ready', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const card = createTransakCard({
      ...SESSION,
      onError,
    });

    await card.mount('slot');
    const iframe = getMountedIframe();

    if (!iframe?.contentWindow) throw new Error('Expected card iframe to be mounted');

    const postMessageSpy = vi.fn();

    Object.defineProperty(iframe.contentWindow, 'postMessage', {
      configurable: true,
      value: postMessageSpy,
    });

    card.submit();

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_STATE' });
    expect(postMessageSpy).not.toHaveBeenCalled();
  });
});
