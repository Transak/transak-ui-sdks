import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { APPLE_PAY_EVENT } from '@transak/ui-components-core';

import { createTransakApplePay } from './createTransakApplePay';

const UI_MODULE_URL = 'https://apple-pay-local.transak.com:5020/?sessionId=abc';
const UI_MODULE_ORIGIN = 'https://apple-pay-local.transak.com:5020';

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

const getMountedIframe = () => document.querySelector<HTMLIFrameElement>('iframe[data-transak-ui-module="apple-pay"]');

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('createTransakApplePay', () => {
  it('inserts an iframe with the session url and allow=payment attribute', async () => {
    createContainer('slot');
    const applePay = createTransakApplePay({
      session: { uiModuleUrl: UI_MODULE_URL },
    });

    await applePay.mount('slot');

    const iframe = getMountedIframe();

    expect(iframe).not.toBeNull();
    expect(iframe?.src).toBe(UI_MODULE_URL);
    expect(iframe?.getAttribute('allow')).toBe('payment');
    expect(iframe?.getAttribute('title')).toBe('Apple Pay');
    expect(iframe?.parentElement?.id).toBe('slot');
  });

  it('fires onError with INVALID_OPTIONS when the container is missing', async () => {
    const onError = vi.fn();
    const applePay = createTransakApplePay({
      session: { uiModuleUrl: UI_MODULE_URL },
      onError,
    });

    await applePay.mount('not-there');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS' });
    expect(getMountedIframe()).toBeNull();
  });

  it('fires onError with INVALID_OPTIONS when uiModuleUrl is invalid', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const applePay = createTransakApplePay({
      session: { uiModuleUrl: 'not a url' },
      onError,
    });

    await applePay.mount('slot');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS' });
  });

  it('fires onReady when the MFE emits the ready event', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const applePay = createTransakApplePay({
      session: { uiModuleUrl: UI_MODULE_URL },
      onReady,
    });

    await applePay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: APPLE_PAY_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onPaymentCaptured with requestId', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onPaymentCaptured = vi.fn();
    const applePay = createTransakApplePay({
      session: { uiModuleUrl: UI_MODULE_URL },
      onReady,
      onPaymentCaptured,
    });

    await applePay.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: APPLE_PAY_EVENT.READY });
    postMfeMessage(iframe, {
      event_id: APPLE_PAY_EVENT.PAYMENT_CAPTURED,
      data: { requestId: 'req_42' },
    });

    expect(onPaymentCaptured).toHaveBeenCalledWith({ requestId: 'req_42' });
  });

  it('ignores messages from a different origin', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const applePay = createTransakApplePay({
      session: { uiModuleUrl: UI_MODULE_URL },
      onReady,
    });

    await applePay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: APPLE_PAY_EVENT.READY }, { origin: 'https://evil.example.com' });

    expect(onReady).not.toHaveBeenCalled();
  });

  it('ignores messages whose source is not the mounted iframe', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const applePay = createTransakApplePay({
      session: { uiModuleUrl: UI_MODULE_URL },
      onReady,
    });

    await applePay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: APPLE_PAY_EVENT.READY }, { source: window });

    expect(onReady).not.toHaveBeenCalled();
  });

  it('unmount removes the iframe and stops listening', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const applePay = createTransakApplePay({
      session: { uiModuleUrl: UI_MODULE_URL },
      onReady,
    });

    await applePay.mount('slot');
    const iframe = getMountedIframe();

    applePay.unmount();
    postMfeMessage(iframe, { event_id: APPLE_PAY_EVENT.READY });

    expect(getMountedIframe()).toBeNull();
    expect(onReady).not.toHaveBeenCalled();
  });

  it('mounts again after a captured terminal state and re-fires callbacks', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onPaymentCaptured = vi.fn();
    const applePay = createTransakApplePay({
      session: { uiModuleUrl: UI_MODULE_URL },
      onReady,
      onPaymentCaptured,
    });

    await applePay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: APPLE_PAY_EVENT.READY });
    postMfeMessage(getMountedIframe(), {
      event_id: APPLE_PAY_EVENT.PAYMENT_CAPTURED,
      data: { requestId: 'req_first' },
    });

    applePay.unmount();
    expect(getMountedIframe()).toBeNull();

    await applePay.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: APPLE_PAY_EVENT.READY });
    postMfeMessage(getMountedIframe(), {
      event_id: APPLE_PAY_EVENT.PAYMENT_CAPTURED,
      data: { requestId: 'req_second' },
    });

    expect(onReady).toHaveBeenCalledTimes(2);
    expect(onPaymentCaptured).toHaveBeenCalledTimes(2);
    expect(onPaymentCaptured).toHaveBeenNthCalledWith(2, { requestId: 'req_second' });
  });

  it('routes error events through onError', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onError = vi.fn();
    const applePay = createTransakApplePay({
      session: { uiModuleUrl: UI_MODULE_URL },
      onReady,
      onError,
    });

    await applePay.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: APPLE_PAY_EVENT.READY });
    postMfeMessage(iframe, {
      event_id: APPLE_PAY_EVENT.PAYMENT_ERROR,
      data: { code: 'PAYMENT_CAPTURE_FAILED' },
    });

    expect(onError).toHaveBeenCalledWith({ code: 'PAYMENT_CAPTURE_FAILED' });
  });
});
