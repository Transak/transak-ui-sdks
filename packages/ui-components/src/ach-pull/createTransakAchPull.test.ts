import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { ACH_PULL_EVENT } from '@transak/ui-components-core';

import { createTransakAchPull } from './createTransakAchPull';

const SESSION = { sessionId: 'abc', environment: 'STAGING' } as const;
const UI_MODULE_URL = 'https://ach-pull-stg.transak.com/?sessionId=abc';
const UI_MODULE_ORIGIN = 'https://ach-pull-stg.transak.com';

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

const getMountedIframe = () => document.querySelector<HTMLIFrameElement>('iframe[data-transak-ui-module="ach-pull"]');

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('createTransakAchPull', () => {
  it('inserts an iframe with the session url and allow=payment attribute', async () => {
    createContainer('slot');
    const achPull = createTransakAchPull({
      ...SESSION,
    });

    await achPull.mount('slot');

    const iframe = getMountedIframe();

    expect(iframe).not.toBeNull();
    expect(iframe?.src).toBe(UI_MODULE_URL);
    expect(iframe?.getAttribute('allow')).toBe('payment');
    expect(iframe?.getAttribute('title')).toBe('Bank Linking');
    expect(iframe?.parentElement?.id).toBe('slot');
  });

  it('fires onError with INVALID_OPTIONS when the container is missing', async () => {
    const onError = vi.fn();
    const achPull = createTransakAchPull({
      ...SESSION,
      onError,
    });

    await achPull.mount('not-there');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS' });
    expect(getMountedIframe()).toBeNull();
  });

  it('fires onError with INVALID_OPTIONS when sessionId is empty', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const achPull = createTransakAchPull({
      sessionId: '',
      environment: 'STAGING',
      onError,
    });

    await achPull.mount('slot');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS' });
  });

  it('fires onError with INVALID_OPTIONS when environment is invalid', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const achPull = createTransakAchPull({
      sessionId: 'abc',
      // @ts-expect-error — testing runtime validation of an invalid environment value
      environment: 'staging',
      onError,
    });

    await achPull.mount('slot');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS' });
  });

  it('fires onReady when the MFE emits the ready event', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const achPull = createTransakAchPull({
      ...SESSION,
      onReady,
    });

    await achPull.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: ACH_PULL_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onSuccess with requestId', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onSuccess = vi.fn();
    const achPull = createTransakAchPull({
      ...SESSION,
      onReady,
      onSuccess,
    });

    await achPull.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: ACH_PULL_EVENT.READY });
    postMfeMessage(iframe, {
      event_id: ACH_PULL_EVENT.SUCCESS,
      data: { requestId: 'req_42' },
    });

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req_42' });
  });

  it('fires onClose when the widget is dismissed, without ending the session', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onClose = vi.fn();
    const achPull = createTransakAchPull({
      ...SESSION,
      onReady,
      onClose,
    });

    await achPull.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: ACH_PULL_EVENT.READY });
    postMfeMessage(iframe, { event_id: ACH_PULL_EVENT.CLOSED });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(getMountedIframe()).not.toBeNull();
  });

  it('ignores messages from a different origin', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const achPull = createTransakAchPull({
      ...SESSION,
      onReady,
    });

    await achPull.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: ACH_PULL_EVENT.READY }, { origin: 'https://evil.example.com' });

    expect(onReady).not.toHaveBeenCalled();
  });

  it('ignores messages whose source is not the mounted iframe', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const achPull = createTransakAchPull({
      ...SESSION,
      onReady,
    });

    await achPull.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: ACH_PULL_EVENT.READY }, { source: window });

    expect(onReady).not.toHaveBeenCalled();
  });

  it('unmount removes the iframe and stops listening', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const achPull = createTransakAchPull({
      ...SESSION,
      onReady,
    });

    await achPull.mount('slot');
    const iframe = getMountedIframe();

    achPull.unmount();
    postMfeMessage(iframe, { event_id: ACH_PULL_EVENT.READY });

    expect(getMountedIframe()).toBeNull();
    expect(onReady).not.toHaveBeenCalled();
  });

  it('mounts again after a captured terminal state and re-fires callbacks', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onSuccess = vi.fn();
    const achPull = createTransakAchPull({
      ...SESSION,
      onReady,
      onSuccess,
    });

    await achPull.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: ACH_PULL_EVENT.READY });
    postMfeMessage(getMountedIframe(), {
      event_id: ACH_PULL_EVENT.SUCCESS,
      data: { requestId: 'req_first' },
    });

    achPull.unmount();
    expect(getMountedIframe()).toBeNull();

    await achPull.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: ACH_PULL_EVENT.READY });
    postMfeMessage(getMountedIframe(), {
      event_id: ACH_PULL_EVENT.SUCCESS,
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
    const achPull = createTransakAchPull({
      ...SESSION,
      onReady,
      onError,
    });

    await achPull.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: ACH_PULL_EVENT.READY });
    postMfeMessage(iframe, {
      event_id: ACH_PULL_EVENT.ERROR,
      data: { errorCode: 'BANK_LINKING_FAILED' },
    });

    expect(onError).toHaveBeenCalledWith({ code: 'BANK_LINKING_FAILED' });
  });
});
