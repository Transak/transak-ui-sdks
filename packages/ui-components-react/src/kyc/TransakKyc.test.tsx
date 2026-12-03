/* eslint-disable testing-library/no-node-access */
import { createRef, useRef } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render } from '@testing-library/react';
import { createTransakKyc } from '@transak/ui-components';

import { KYC_EVENT } from '@transak/ui-components-core';

import { TransakKyc } from './TransakKyc';
import type { TransakKycRef } from './TransakKyc';

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();

  return { ...actual, useRef: vi.fn(actual.useRef) };
});

vi.mock('@transak/ui-components', { spy: true });

const SESSION_ID = 'abc';
const ENVIRONMENT = 'STAGING';
const UI_MODULE_URL = 'https://kyc-stg.transak.com/?sessionId=abc';
const UI_MODULE_ORIGIN = 'https://kyc-stg.transak.com';

const FLOW_STATE = {
  canGoBack: false,
  canGoNext: true,
  isSubmitting: false,
  name: 'Personal details',
  ctaText: 'Continue',
};

const findIframe = () => document.querySelector<HTMLIFrameElement>('iframe[data-transak-ui-module="kyc"]');

const postFromIframe = (data: unknown) => {
  const iframe = findIframe();
  const event = new MessageEvent('message', {
    data,
    origin: UI_MODULE_ORIGIN,
    source: iframe?.contentWindow as Window | null,
  });

  act(() => {
    window.dispatchEvent(event);
  });
};

const spyOnIframePostMessage = () => {
  const iframe = findIframe();

  if (!iframe?.contentWindow) throw new Error('Expected kyc iframe to be mounted');

  const postMessageSpy = vi.fn();

  Object.defineProperty(iframe.contentWindow, 'postMessage', {
    configurable: true,
    value: postMessageSpy,
  });

  return postMessageSpy;
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<TransakKyc>', () => {
  it('renders a container div and mounts an iframe with the session url', () => {
    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const iframe = findIframe();

    expect(iframe).not.toBeNull();
    expect(iframe?.src).toBe(UI_MODULE_URL);
    expect(iframe?.parentElement).toHaveAttribute('data-transak-ui-module', 'kyc-container');
    expect(iframe?.parentElement).not.toHaveAttribute('id');
  });

  it('fires onReady when the MFE signals ready', () => {
    const onReady = vi.fn();

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
      />,
    );

    postFromIframe({ event_id: KYC_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onStateChange with the flow state', () => {
    const onStateChange = vi.fn();

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onStateChange={onStateChange}
      />,
    );

    postFromIframe({ event_id: KYC_EVENT.READY });
    postFromIframe({ event_id: KYC_EVENT.STATE_CHANGE, data: FLOW_STATE });

    expect(onStateChange).toHaveBeenCalledWith(FLOW_STATE);
  });

  it('fires onSubmitted with the kyc status', () => {
    const onSubmitted = vi.fn();

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onSubmitted={onSubmitted}
      />,
    );

    postFromIframe({ event_id: KYC_EVENT.READY });
    postFromIframe({ event_id: KYC_EVENT.SUBMITTED, data: { kycStatus: 'SUBMITTED' } });

    expect(onSubmitted).toHaveBeenCalledWith({ kycStatus: 'SUBMITTED' });
  });

  it('routes error events through onError', () => {
    const onError = vi.fn();

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onError={onError}
      />,
    );

    postFromIframe({ event_id: KYC_EVENT.READY });
    postFromIframe({ event_id: KYC_EVENT.ERROR, data: { code: 'STEP_SUBMIT_FAILED' } });

    expect(onError).toHaveBeenCalledWith({ code: 'STEP_SUBMIT_FAILED' });
  });

  it('routes dismiss events through onDismiss', () => {
    const onDismiss = vi.fn();

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onDismiss={onDismiss}
      />,
    );

    postFromIframe({ event_id: KYC_EVENT.READY });
    postFromIframe({ event_id: KYC_EVENT.DISMISS });

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('uses the latest callback after a re-render without remounting', () => {
    const firstOnReady = vi.fn();
    const { rerender } = render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={firstOnReady}
      />,
    );

    const iframeBefore = findIframe();

    const secondOnReady = vi.fn();

    rerender(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={secondOnReady}
      />,
    );

    const iframeAfter = findIframe();

    expect(iframeAfter).toBe(iframeBefore);

    postFromIframe({ event_id: KYC_EVENT.READY });

    expect(firstOnReady).not.toHaveBeenCalled();
    expect(secondOnReady).toHaveBeenCalledTimes(1);
  });

  it('remounts when session changes', () => {
    const { rerender } = render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const firstIframe = findIframe();

    expect(firstIframe).not.toBeNull();

    const nextUrl = 'https://kyc-stg.transak.com/?sessionId=xyz';

    rerender(
      <TransakKyc
        sessionId="xyz"
        environment={ENVIRONMENT}
      />,
    );

    const secondIframe = findIframe();

    expect(secondIframe).not.toBeNull();
    expect(secondIframe).not.toBe(firstIframe);
    expect(secondIframe?.src).toBe(nextUrl);
  });

  it('mounts nothing when the container ref is empty', () => {
    vi.mocked(createTransakKyc).mockClear();
    vi.mocked(useRef).mockReturnValueOnce(Object.defineProperty({ current: null }, 'current', { get: () => null, set: () => undefined }));

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    expect(createTransakKyc).not.toHaveBeenCalled();
    expect(findIframe()).toBeNull();
  });

  it('swallows a rejected mount', async () => {
    const mount = vi.fn().mockRejectedValue(new Error('mount failed'));

    vi.mocked(createTransakKyc).mockReturnValueOnce({ mount, next: vi.fn(), back: vi.fn(), unmount: vi.fn() });

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    await vi.waitFor(() => expect(mount).toHaveBeenCalled());
  });

  it('unmounting the component removes the iframe', () => {
    const { unmount } = render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    unmount();

    expect(findIframe()).toBeNull();
  });

  it('exposes next() and back() on the ref that post the commands to the iframe', () => {
    const ref = createRef<TransakKycRef>();

    render(
      <TransakKyc
        ref={ref}
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const postMessageSpy = spyOnIframePostMessage();

    postFromIframe({ event_id: KYC_EVENT.READY });

    act(() => {
      ref.current?.next();
      ref.current?.back();
    });

    expect(postMessageSpy).toHaveBeenNthCalledWith(1, { event_id: KYC_EVENT.NEXT }, UI_MODULE_ORIGIN);
    expect(postMessageSpy).toHaveBeenNthCalledWith(2, { event_id: KYC_EVENT.BACK }, UI_MODULE_ORIGIN);
  });

  it('next() before ready posts the command without an error', () => {
    const onError = vi.fn();
    const ref = createRef<TransakKycRef>();

    render(
      <TransakKyc
        ref={ref}
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onError={onError}
      />,
    );

    const postMessageSpy = spyOnIframePostMessage();

    act(() => {
      ref.current?.next();
    });

    expect(onError).not.toHaveBeenCalled();
    expect(postMessageSpy).toHaveBeenCalledWith({ event_id: KYC_EVENT.NEXT }, UI_MODULE_ORIGIN);
  });
});
