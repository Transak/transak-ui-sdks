import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { KYC_EVENT, IFRAME_LOAD_TIMEOUT_MS } from '@transak/ui-components-core';

import { createTransakKyc } from './createTransakKyc';

const SESSION = { sessionId: 'abc', environment: 'STAGING' } as const;
const UI_MODULE_URL = 'https://kyc-stg.transak.com/?sessionId=abc';
const UI_MODULE_ORIGIN = 'https://kyc-stg.transak.com';

const FLOW_STATE = {
  canGoBack: false,
  canGoNext: true,
  isSubmitting: false,
  name: 'Personal details',
  ctaText: 'Continue',
};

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

const getMountedIframe = () => document.querySelector<HTMLIFrameElement>('iframe[data-transak-ui-module="kyc"]');

const spyOnIframePostMessage = (iframe: HTMLIFrameElement | null) => {
  if (!iframe?.contentWindow) throw new Error('Expected kyc iframe to be mounted');

  const postMessageSpy = vi.fn();

  Object.defineProperty(iframe.contentWindow, 'postMessage', {
    configurable: true,
    value: postMessageSpy,
  });

  return postMessageSpy;
};

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('createTransakKyc', () => {
  it('inserts an iframe with the session url, camera/microphone and motion sensor permissions', async () => {
    createContainer('slot');
    const kyc = createTransakKyc({ ...SESSION });

    await kyc.mount('slot');

    const iframe = getMountedIframe();

    expect(iframe).not.toBeNull();
    expect(iframe?.src).toBe(UI_MODULE_URL);
    expect(iframe?.getAttribute('allow')).toBe('camera; microphone; accelerometer; gyroscope; magnetometer');
    expect(iframe?.getAttribute('title')).toBe('KYC');
    expect(iframe?.parentElement?.id).toBe('slot');
  });

  it('fires onError with INVALID_OPTIONS when the container is missing', async () => {
    const onError = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onError });

    await kyc.mount('not-there');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS', message: 'Container not found' });
    expect(getMountedIframe()).toBeNull();
  });

  it('fires onError with INVALID_OPTIONS when sessionId is empty', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const kyc = createTransakKyc({ sessionId: '', environment: 'STAGING', onError });

    await kyc.mount('slot');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_OPTIONS', message: 'sessionId must be a non-empty string' });
  });

  it('fires onError with INVALID_OPTIONS when environment is invalid', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const kyc = createTransakKyc({
      sessionId: 'abc',
      // @ts-expect-error — testing runtime validation of an invalid environment value
      environment: 'staging',
      onError,
    });

    await kyc.mount('slot');

    expect(onError).toHaveBeenCalledWith({
      code: 'INVALID_OPTIONS',
      message: 'Invalid environment: "staging". Expected "LOCAL", "DEVELOPMENT", "STAGING", or "PRODUCTION".',
    });
  });

  it('fires onReady when the MFE emits the ready event', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onReady });

    await kyc.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: KYC_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onStateChange with the flow state', async () => {
    createContainer('slot');
    const onStateChange = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onStateChange });

    await kyc.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: KYC_EVENT.READY });
    postMfeMessage(iframe, { event_id: KYC_EVENT.STATE_CHANGE, data: FLOW_STATE });

    expect(onStateChange).toHaveBeenCalledWith(FLOW_STATE);
  });

  it('fires onSubmitted with the kyc status', async () => {
    createContainer('slot');
    const onSubmitted = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onSubmitted });

    await kyc.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: KYC_EVENT.READY });
    postMfeMessage(iframe, { event_id: KYC_EVENT.SUBMITTED, data: { kycStatus: 'SUBMITTED' } });

    expect(onSubmitted).toHaveBeenCalledWith({ kycStatus: 'SUBMITTED' });
  });

  it('ignores messages from a different origin', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onReady });

    await kyc.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: KYC_EVENT.READY }, { origin: 'https://evil.example.com' });

    expect(onReady).not.toHaveBeenCalled();
  });

  it('ignores messages whose source is not the mounted iframe', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onReady });

    await kyc.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: KYC_EVENT.READY }, { source: window });

    expect(onReady).not.toHaveBeenCalled();
  });

  it('unmount removes the iframe and stops listening', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onReady });

    await kyc.mount('slot');
    const iframe = getMountedIframe();

    kyc.unmount();
    postMfeMessage(iframe, { event_id: KYC_EVENT.READY });

    expect(getMountedIframe()).toBeNull();
    expect(onReady).not.toHaveBeenCalled();
  });

  it('routes error events through onError', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onError });

    await kyc.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: KYC_EVENT.READY });
    postMfeMessage(iframe, { event_id: KYC_EVENT.ERROR, data: { code: 'STEP_SUBMIT_FAILED' } });

    expect(onError).toHaveBeenCalledWith({ code: 'STEP_SUBMIT_FAILED' });
  });

  it('routes dismiss events through onDismiss', async () => {
    createContainer('slot');
    const onDismiss = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onDismiss });

    await kyc.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: KYC_EVENT.READY });
    postMfeMessage(iframe, { event_id: KYC_EVENT.DISMISS });

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('fires onError with IFRAME_LOAD_FAILED when ready is not received', async () => {
    vi.useFakeTimers();
    createContainer('slot');
    const onError = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onError });

    await kyc.mount('slot');
    vi.advanceTimersByTime(IFRAME_LOAD_TIMEOUT_MS - 1);

    expect(onError).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);

    expect(onError).toHaveBeenCalledWith({ code: 'IFRAME_LOAD_FAILED' });
  });

  it('posts the next and back commands to the kyc iframe after ready', async () => {
    createContainer('slot');
    const kyc = createTransakKyc({ ...SESSION });

    await kyc.mount('slot');
    const iframe = getMountedIframe();
    const postMessageSpy = spyOnIframePostMessage(iframe);

    postMfeMessage(iframe, { event_id: KYC_EVENT.READY });
    kyc.next();
    kyc.back();

    expect(postMessageSpy).toHaveBeenNthCalledWith(1, { event_id: KYC_EVENT.NEXT }, UI_MODULE_ORIGIN);
    expect(postMessageSpy).toHaveBeenNthCalledWith(2, { event_id: KYC_EVENT.BACK }, UI_MODULE_ORIGIN);
  });

  it('posts next before ready without an error', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onError });

    await kyc.mount('slot');
    const iframe = getMountedIframe();
    const postMessageSpy = spyOnIframePostMessage(iframe);

    kyc.next();

    expect(onError).not.toHaveBeenCalled();
    expect(postMessageSpy).toHaveBeenCalledWith({ event_id: KYC_EVENT.NEXT }, UI_MODULE_ORIGIN);
  });

  it('mounts into a container element', async () => {
    const element = createContainer('slot');
    const kyc = createTransakKyc({ ...SESSION });

    await kyc.mount(element);

    expect(getMountedIframe()?.parentElement).toBe(element);
  });

  it('fires onError with INVALID_STATE when mounted twice', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onError });

    await kyc.mount('slot');
    await kyc.mount('slot');

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_STATE', message: 'Already mounted' });
    expect(document.querySelectorAll('iframe')).toHaveLength(1);
  });

  it('can mount again after a failed mount', async () => {
    const onError = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onError });

    await kyc.mount('slot');
    createContainer('slot');
    await kyc.mount('slot');

    expect(onError).toHaveBeenCalledTimes(1);
    expect(getMountedIframe()).not.toBeNull();
  });

  it('can mount again after unmount', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onError });

    await kyc.mount('slot');
    kyc.unmount();
    await kyc.mount('slot');

    expect(onError).not.toHaveBeenCalled();
    expect(getMountedIframe()).not.toBeNull();
  });

  it('fires onReady when ready arrives after the load timeout', async () => {
    vi.useFakeTimers();
    createContainer('slot');
    const onReady = vi.fn();
    const onError = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onReady, onError });

    await kyc.mount('slot');
    vi.advanceTimersByTime(IFRAME_LOAD_TIMEOUT_MS);
    postMfeMessage(getMountedIframe(), { event_id: KYC_EVENT.READY });

    expect(onError).toHaveBeenCalledWith({ code: 'IFRAME_LOAD_FAILED' });
    expect(onReady).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('keeps forwarding errors after an earlier error', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onError });

    await kyc.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: KYC_EVENT.READY });
    postMfeMessage(iframe, { event_id: KYC_EVENT.ERROR, data: { code: 'FIRST' } });
    postMfeMessage(iframe, { event_id: KYC_EVENT.ERROR, data: { code: 'SECOND' } });

    expect(onError).toHaveBeenNthCalledWith(1, { code: 'FIRST' });
    expect(onError).toHaveBeenNthCalledWith(2, { code: 'SECOND' });
  });

  it('keeps relaying state changes and commands after a step error', async () => {
    createContainer('slot');
    const onStateChange = vi.fn();
    const onError = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onStateChange, onError });

    await kyc.mount('slot');
    const iframe = getMountedIframe();
    const postMessageSpy = spyOnIframePostMessage(iframe);

    postMfeMessage(iframe, { event_id: KYC_EVENT.READY });
    postMfeMessage(iframe, { event_id: KYC_EVENT.ERROR, data: { code: 'STEP_SUBMIT_FAILED', message: 'Invalid phone number' } });
    postMfeMessage(iframe, { event_id: KYC_EVENT.STATE_CHANGE, data: FLOW_STATE });
    kyc.next();

    expect(onError).toHaveBeenCalledWith({ code: 'STEP_SUBMIT_FAILED', message: 'Invalid phone number' });
    expect(onStateChange).toHaveBeenCalledWith(FLOW_STATE);
    expect(postMessageSpy).toHaveBeenCalledWith({ event_id: KYC_EVENT.NEXT }, UI_MODULE_ORIGIN);
  });

  it('keeps relaying events after submission', async () => {
    createContainer('slot');
    const onStateChange = vi.fn();
    const onError = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onStateChange, onError });

    await kyc.mount('slot');
    const iframe = getMountedIframe();

    postMfeMessage(iframe, { event_id: KYC_EVENT.READY });
    postMfeMessage(iframe, { event_id: KYC_EVENT.SUBMITTED, data: { kycStatus: 'SUBMITTED' } });
    postMfeMessage(iframe, { event_id: KYC_EVENT.STATE_CHANGE, data: FLOW_STATE });
    postMfeMessage(iframe, { event_id: KYC_EVENT.ERROR, data: { code: 'STEP_SUBMIT_FAILED' } });

    expect(onStateChange).toHaveBeenCalledWith(FLOW_STATE);
    expect(onError).toHaveBeenCalledWith({ code: 'STEP_SUBMIT_FAILED' });
  });

  it('ignores commands when not mounted', async () => {
    createContainer('slot');
    const onError = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onError });

    await kyc.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: KYC_EVENT.READY });
    kyc.unmount();
    kyc.back();

    expect(onError).not.toHaveBeenCalled();
  });

  it('ignores messages that are not module events', async () => {
    createContainer('slot');
    const onReady = vi.fn();
    const onError = vi.fn();
    const kyc = createTransakKyc({ ...SESSION, onReady, onError });

    await kyc.mount('slot');
    postMfeMessage(getMountedIframe(), { event_id: 'SOMETHING_ELSE' });

    expect(onReady).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });
});
