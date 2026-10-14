import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { CARD_EVENT, IFRAME_LOAD_TIMEOUT_MS } from '@transak/ui-components-core';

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

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS', message: 'Container not found' });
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

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS', message: 'sessionId must be a non-empty string' });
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

    expect(onError).toHaveBeenCalledWith({
      code: 'INVALID_OPTIONS',
      message: 'Invalid environment: "staging". Expected "LOCAL", "DEVELOPMENT", "STAGING", or "PRODUCTION".',
    });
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
    vi.advanceTimersByTime(IFRAME_LOAD_TIMEOUT_MS - 1);

    expect(onError).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);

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

  it('posts submit before ready without an error', async () => {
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

    expect(onError).not.toHaveBeenCalled();
    expect(postMessageSpy).toHaveBeenCalledWith({ event_id: CARD_EVENT.SUBMIT }, UI_MODULE_ORIGIN);
  });

  it('mounts into a container element', async () => {
    const element = createContainer('slot');
    const card = createTransakCard({ ...SESSION });

    await card.mount(element);

    expect(getMountedIframe()?.parentElement).toBe(element);
  });

  it('fires onError with INVALID_STATE when mounted twice', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const card = createTransakCard({ ...SESSION, onError });

    await card.mount('slot');
    await card.mount('slot');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_STATE', message: 'Already mounted' });
    expect(document.querySelectorAll('iframe')).toHaveLength(1);
  });

  it('can mount again after a failed mount', async () => {
    const onError = vi.fn();
    const card = createTransakCard({ ...SESSION, onError });

    await card.mount('slot');
    createContainer('slot');
    await card.mount('slot');

    expect(onError).toHaveBeenCalledTimes(1);
    expect(getMountedIframe()).not.toBeNull();
  });

  it('can mount again after unmount', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const card = createTransakCard({ ...SESSION, onError });

    await card.mount('slot');
    card.unmount();
    await card.mount('slot');

    expect(onError).not.toHaveBeenCalled();
    expect(getMountedIframe()).not.toBeNull();
  });

  it('fires onReady when ready arrives after the load timeout', async () => {
    vi.useFakeTimers();
    createContainer('slot');
    const onReady = vi.fn();
    const onError = vi.fn();
    const card = createTransakCard({ ...SESSION, onReady, onError });

    await card.mount('slot');
    vi.advanceTimersByTime(IFRAME_LOAD_TIMEOUT_MS);
    postMfeMessage(getMountedIframe(), { event_id: CARD_EVENT.READY });

    expect(onError).toHaveBeenCalledWith({ code: 'IFRAME_LOAD_FAILED' });
    expect(onReady).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('keeps forwarding errors after an earlier error', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const card = createTransakCard({ ...SESSION, onError });

    await card.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: CARD_EVENT.READY });
    postMfeMessage(iframe, { event_id: CARD_EVENT.ERROR, data: { code: 'FIRST' } });
    postMfeMessage(iframe, { event_id: CARD_EVENT.ERROR, data: { code: 'SECOND' } });

    expect(onError).toHaveBeenNthCalledWith(1, { code: 'FIRST' });
    expect(onError).toHaveBeenNthCalledWith(2, { code: 'SECOND' });
  });

  it('keeps relaying changes and submit after an error', async () => {
    createContainer('slot');
    const onChange = vi.fn();
    const onError = vi.fn();
    const card = createTransakCard({ ...SESSION, onChange, onError });

    await card.mount('slot');
    const iframe = getMountedIframe();

    if (!iframe?.contentWindow) throw new Error('Expected card iframe to be mounted');

    const postMessageSpy = vi.fn();

    Object.defineProperty(iframe.contentWindow, 'postMessage', { configurable: true, value: postMessageSpy });

    postMfeMessage(iframe, { event_id: CARD_EVENT.READY });
    postMfeMessage(iframe, { event_id: CARD_EVENT.ERROR, data: { code: 'PAYMENT_CAPTURE_FAILED' } });
    postMfeMessage(iframe, { event_id: CARD_EVENT.CHANGE, data: { isValid: true } });
    card.submit();

    expect(onError).toHaveBeenCalledWith({ code: 'PAYMENT_CAPTURE_FAILED' });
    expect(onChange).toHaveBeenCalledWith({ isValid: true });
    expect(postMessageSpy).toHaveBeenCalledWith({ event_id: CARD_EVENT.SUBMIT }, UI_MODULE_ORIGIN);
  });

  it('ignores submit when not mounted', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const card = createTransakCard({ ...SESSION, onError });

    await card.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: CARD_EVENT.READY });
    card.unmount();
    card.submit();

    expect(onError).not.toHaveBeenCalled();
  });

  it('ignores messages that are not module events', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onError = vi.fn();
    const card = createTransakCard({ ...SESSION, onReady, onError });

    await card.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: 'SOMETHING_ELSE' });

    expect(onReady).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });
});
