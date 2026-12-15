import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { REVOLUT_PAY_EVENT, IFRAME_LOAD_TIMEOUT_MS } from '@transak/ui-components-core';

import { createTransakRevolutPay } from './createTransakRevolutPay';

const SESSION = { sessionId: 'abc', environment: 'STAGING' } as const;
const UI_MODULE_URL = 'https://revolut-pay-stg.transak.com/?sessionId=abc';
const UI_MODULE_ORIGIN = 'https://revolut-pay-stg.transak.com';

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

const getMountedIframe = () => document.querySelector<HTMLIFrameElement>('iframe[data-transak-ui-module="revolut-pay"]');

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('createTransakRevolutPay', () => {
  it('inserts an iframe with the session url and allow=payment attribute', async () => {
    createContainer('slot');
    const revolutPay = createTransakRevolutPay({
      ...SESSION,
    });

    await revolutPay.mount('slot');

    const iframe = getMountedIframe();

    expect(iframe).not.toBeNull();
    expect(iframe?.src).toBe(UI_MODULE_URL);
    expect(iframe?.getAttribute('allow')).toBe('payment');
    expect(iframe?.getAttribute('title')).toBe('Revolut Pay');
    expect(iframe?.parentElement?.id).toBe('slot');
  });

  it('adds the paymentToken to the iframe url when given', async () => {
    createContainer('slot');
    const revolutPay = createTransakRevolutPay({ ...SESSION, paymentToken: 'tok-1' });

    await revolutPay.mount('slot');

    expect(getMountedIframe()?.src).toBe(`${UI_MODULE_URL}&paymentToken=tok-1`);
  });

  it('fires onError with INVALID_OPTIONS when the container is missing', async () => {
    const onError = vi.fn();
    const revolutPay = createTransakRevolutPay({
      ...SESSION,
      onError,
    });

    await revolutPay.mount('not-there');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS', message: 'Container not found' });
    expect(getMountedIframe()).toBeNull();
  });

  it('fires onError with INVALID_OPTIONS when sessionId is empty', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const revolutPay = createTransakRevolutPay({
      sessionId: '',
      environment: 'STAGING',
      onError,
    });

    await revolutPay.mount('slot');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS', message: 'sessionId must be a non-empty string' });
  });

  it('fires onError with INVALID_OPTIONS when environment is invalid', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const revolutPay = createTransakRevolutPay({
      sessionId: 'abc',
      // @ts-expect-error — testing runtime validation of an invalid environment value
      environment: 'staging',
      onError,
    });

    await revolutPay.mount('slot');

    expect(onError).toHaveBeenCalledWith({
      code: 'INVALID_OPTIONS',
      message: 'Invalid environment: "staging". Expected "LOCAL", "DEVELOPMENT", "STAGING", or "PRODUCTION".',
    });
  });

  it('fires onReady when the MFE emits the ready event', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const revolutPay = createTransakRevolutPay({
      ...SESSION,
      onReady,
    });

    await revolutPay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: REVOLUT_PAY_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onClick when the MFE emits the button click event', async () => {
    createContainer('slot');
    const onClick = vi.fn();
    const revolutPay = createTransakRevolutPay({
      ...SESSION,
      onClick,
    });

    await revolutPay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: REVOLUT_PAY_EVENT.CLICK });

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('fires onSuccess with requestId', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onSuccess = vi.fn();
    const revolutPay = createTransakRevolutPay({
      ...SESSION,
      onReady,
      onSuccess,
    });

    await revolutPay.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: REVOLUT_PAY_EVENT.READY });
    postMfeMessage(iframe, {
      event_id: REVOLUT_PAY_EVENT.SUCCESS,
      data: { requestId: 'req_42' },
    });

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req_42' });
  });

  it('ignores messages from a different origin', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const revolutPay = createTransakRevolutPay({
      ...SESSION,
      onReady,
    });

    await revolutPay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: REVOLUT_PAY_EVENT.READY }, { origin: 'https://evil.example.com' });

    expect(onReady).not.toHaveBeenCalled();
  });

  it('ignores messages whose source is not the mounted iframe', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const revolutPay = createTransakRevolutPay({
      ...SESSION,
      onReady,
    });

    await revolutPay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: REVOLUT_PAY_EVENT.READY }, { source: window });

    expect(onReady).not.toHaveBeenCalled();
  });

  it('unmount removes the iframe and stops listening', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const revolutPay = createTransakRevolutPay({
      ...SESSION,
      onReady,
    });

    await revolutPay.mount('slot');
    const iframe = getMountedIframe();

    revolutPay.unmount();
    postMfeMessage(iframe, { event_id: REVOLUT_PAY_EVENT.READY });

    expect(getMountedIframe()).toBeNull();
    expect(onReady).not.toHaveBeenCalled();
  });

  it('mounts again after a captured terminal state and re-fires callbacks', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onSuccess = vi.fn();
    const revolutPay = createTransakRevolutPay({
      ...SESSION,
      onReady,
      onSuccess,
    });

    await revolutPay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: REVOLUT_PAY_EVENT.READY });
    postMfeMessage(getMountedIframe(), {
      event_id: REVOLUT_PAY_EVENT.SUCCESS,
      data: { requestId: 'req_first' },
    });

    revolutPay.unmount();
    expect(getMountedIframe()).toBeNull();

    await revolutPay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: REVOLUT_PAY_EVENT.READY });
    postMfeMessage(getMountedIframe(), {
      event_id: REVOLUT_PAY_EVENT.SUCCESS,
      data: { requestId: 'req_second' },
    });

    expect(onReady).toHaveBeenCalledTimes(2);
    expect(onSuccess).toHaveBeenCalledTimes(2);
    expect(onSuccess).toHaveBeenNthCalledWith(2, { requestId: 'req_second' });
  });

  it('routes error events through onError', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onError = vi.fn();
    const revolutPay = createTransakRevolutPay({
      ...SESSION,
      onReady,
      onError,
    });

    await revolutPay.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: REVOLUT_PAY_EVENT.READY });
    postMfeMessage(iframe, {
      event_id: REVOLUT_PAY_EVENT.ERROR,
      data: { code: 'PAYMENT_CAPTURE_FAILED', message: 'Payment declined' },
    });

    expect(onError).toHaveBeenCalledWith({ code: 'PAYMENT_CAPTURE_FAILED', message: 'Payment declined' });
  });

  it('mounts into a container element', async () => {
    const element = createContainer('slot');
    const revolutPay = createTransakRevolutPay({ ...SESSION });

    await revolutPay.mount(element);

    expect(getMountedIframe()?.parentElement).toBe(element);
  });

  it('fires onError with INVALID_STATE when mounted twice', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const revolutPay = createTransakRevolutPay({ ...SESSION, onError });

    await revolutPay.mount('slot');
    await revolutPay.mount('slot');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_STATE', message: 'Already mounted' });
    expect(document.querySelectorAll('iframe')).toHaveLength(1);
  });

  it('can mount again after a failed mount', async () => {
    const onError = vi.fn();
    const revolutPay = createTransakRevolutPay({ ...SESSION, onError });

    await revolutPay.mount('slot');
    createContainer('slot');
    await revolutPay.mount('slot');

    expect(onError).toHaveBeenCalledTimes(1);
    expect(getMountedIframe()).not.toBeNull();
  });

  it('can mount again after unmount', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const revolutPay = createTransakRevolutPay({ ...SESSION, onError });

    await revolutPay.mount('slot');
    revolutPay.unmount();
    await revolutPay.mount('slot');

    expect(onError).not.toHaveBeenCalled();
    expect(getMountedIframe()).not.toBeNull();
  });

  it('fires onReady when ready arrives after the load timeout', async () => {
    vi.useFakeTimers();
    createContainer('slot');
    const onReady = vi.fn();
    const onError = vi.fn();
    const revolutPay = createTransakRevolutPay({ ...SESSION, onReady, onError });

    await revolutPay.mount('slot');
    vi.advanceTimersByTime(IFRAME_LOAD_TIMEOUT_MS);
    postMfeMessage(getMountedIframe(), { event_id: REVOLUT_PAY_EVENT.READY });

    expect(onError).toHaveBeenCalledWith({ code: 'IFRAME_LOAD_FAILED' });
    expect(onReady).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('does not fire IFRAME_LOAD_FAILED after a resume that succeeds without ready', async () => {
    vi.useFakeTimers();
    createContainer('slot');
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const revolutPay = createTransakRevolutPay({ ...SESSION, paymentToken: 'tok_1', onSuccess, onError });

    await revolutPay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: REVOLUT_PAY_EVENT.SUCCESS, data: { requestId: 'req_42' } });
    vi.advanceTimersByTime(IFRAME_LOAD_TIMEOUT_MS);

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req_42' });
    expect(onError).not.toHaveBeenCalled();
  });

  it('does not fire IFRAME_LOAD_FAILED after a resume that errors without ready', async () => {
    vi.useFakeTimers();
    createContainer('slot');
    const onError = vi.fn();
    const revolutPay = createTransakRevolutPay({ ...SESSION, paymentToken: 'tok_1', onError });

    await revolutPay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: REVOLUT_PAY_EVENT.ERROR, data: { code: 'PAYMENT_CAPTURE_FAILED' } });
    vi.advanceTimersByTime(IFRAME_LOAD_TIMEOUT_MS);

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'PAYMENT_CAPTURE_FAILED' }));
  });

  it('keeps forwarding errors after an earlier error', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const revolutPay = createTransakRevolutPay({ ...SESSION, onError });

    await revolutPay.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: REVOLUT_PAY_EVENT.READY });
    postMfeMessage(iframe, { event_id: REVOLUT_PAY_EVENT.ERROR, data: { code: 'FIRST' } });
    postMfeMessage(iframe, { event_id: REVOLUT_PAY_EVENT.ERROR, data: { code: 'SECOND' } });

    expect(onError).toHaveBeenNthCalledWith(1, { code: 'FIRST' });
    expect(onError).toHaveBeenNthCalledWith(2, { code: 'SECOND' });
  });

  it('keeps forwarding errors after success', async () => {
    createContainer('slot');
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const revolutPay = createTransakRevolutPay({ ...SESSION, onSuccess, onError });

    await revolutPay.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: REVOLUT_PAY_EVENT.READY });
    postMfeMessage(iframe, { event_id: REVOLUT_PAY_EVENT.SUCCESS, data: { requestId: 'req-1' } });
    postMfeMessage(iframe, { event_id: REVOLUT_PAY_EVENT.ERROR, data: { code: 'PAYMENT_FAILED' } });

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req-1' });
    expect(onError).toHaveBeenCalledWith({ code: 'PAYMENT_FAILED' });
  });

  it('ignores messages that are not module events', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onError = vi.fn();
    const revolutPay = createTransakRevolutPay({ ...SESSION, onReady, onError });

    await revolutPay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: 'SOMETHING_ELSE' });

    expect(onReady).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });
});
