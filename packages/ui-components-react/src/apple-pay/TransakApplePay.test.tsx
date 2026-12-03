/* eslint-disable testing-library/no-node-access */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render } from '@testing-library/react';
import { useRef } from 'react';
import { createTransakApplePay } from '@transak/ui-components';

import { APPLE_PAY_EVENT } from '@transak/ui-components-core';

import { TransakApplePay } from './TransakApplePay';

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();

  return { ...actual, useRef: vi.fn(actual.useRef) };
});

vi.mock('@transak/ui-components', { spy: true });

const SESSION_ID = 'abc';
const ENVIRONMENT = 'STAGING';
const UI_MODULE_URL = 'https://apple-pay-stg.transak.com/?sessionId=abc';
const UI_MODULE_ORIGIN = 'https://apple-pay-stg.transak.com';
const CHROME_USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SAFARI_USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15';

const findIframe = () => document.querySelector<HTMLIFrameElement>('iframe[data-transak-ui-module="apple-pay"]');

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

let originalUserAgent: string;

beforeEach(() => {
  originalUserAgent = window.navigator.userAgent;
  Object.defineProperty(window.navigator, 'userAgent', { value: SAFARI_USER_AGENT, configurable: true });

  (window as unknown as { ApplePaySession?: unknown }).ApplePaySession = function ApplePaySessionStub() {};
});

afterEach(() => {
  document.body.innerHTML = '';
  Object.defineProperty(window.navigator, 'userAgent', { value: originalUserAgent, configurable: true });
  delete (window as unknown as { ApplePaySession?: unknown }).ApplePaySession;
});

describe('<TransakApplePay>', () => {
  it('renders a container div and mounts an iframe with the session url', () => {
    render(
      <TransakApplePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const iframe = findIframe();

    expect(iframe).not.toBeNull();
    expect(iframe?.src).toBe(UI_MODULE_URL);
    expect(iframe?.parentElement).toHaveAttribute('data-transak-ui-module', 'apple-pay-container');
    expect(iframe?.parentElement).not.toHaveAttribute('id');
  });

  it('fires onReady when the MFE signals ready', () => {
    const onReady = vi.fn();

    render(
      <TransakApplePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
      />,
    );

    postFromIframe({ event_id: APPLE_PAY_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onClick when the MFE signals a button click', () => {
    const onClick = vi.fn();

    render(
      <TransakApplePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onClick={onClick}
      />,
    );

    postFromIframe({ event_id: APPLE_PAY_EVENT.CLICK });

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('fires onSuccess with the requestId', () => {
    const onSuccess = vi.fn();

    render(
      <TransakApplePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onSuccess={onSuccess}
      />,
    );

    postFromIframe({ event_id: APPLE_PAY_EVENT.READY });
    postFromIframe({ event_id: APPLE_PAY_EVENT.SUCCESS, data: { requestId: 'req_42' } });

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req_42' });
  });

  it('routes error events through onError', () => {
    const onError = vi.fn();

    render(
      <TransakApplePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onError={onError}
      />,
    );

    postFromIframe({ event_id: APPLE_PAY_EVENT.READY });
    postFromIframe({ event_id: APPLE_PAY_EVENT.ERROR, data: { code: 'PAYMENT_CAPTURE_FAILED' } });

    expect(onError).toHaveBeenCalledWith({ code: 'PAYMENT_CAPTURE_FAILED' });
  });

  it('reports UNSUPPORTED_BROWSER and mounts nothing outside Safari', () => {
    const onError = vi.fn();

    Object.defineProperty(window.navigator, 'userAgent', { value: CHROME_USER_AGENT, configurable: true });

    render(
      <TransakApplePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onError={onError}
      />,
    );

    expect(onError).toHaveBeenCalledWith({ code: 'UNSUPPORTED_BROWSER' });
    expect(findIframe()).toBeNull();
  });

  it('reports UNSUPPORTED_BROWSER when Safari has no ApplePaySession', () => {
    const onError = vi.fn();

    delete (window as unknown as { ApplePaySession?: unknown }).ApplePaySession;

    render(
      <TransakApplePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onError={onError}
      />,
    );

    expect(onError).toHaveBeenCalledWith({ code: 'UNSUPPORTED_BROWSER' });
    expect(findIframe()).toBeNull();
  });

  it('does not fail without an onError handler in an unsupported browser', () => {
    Object.defineProperty(window.navigator, 'userAgent', { value: CHROME_USER_AGENT, configurable: true });

    expect(() =>
      render(
        <TransakApplePay
          sessionId={SESSION_ID}
          environment={ENVIRONMENT}
        />,
      ),
    ).not.toThrow();
    expect(findIframe()).toBeNull();
  });

  it('uses the latest callback after a re-render without remounting', () => {
    const firstOnReady = vi.fn();
    const { rerender } = render(
      <TransakApplePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={firstOnReady}
      />,
    );

    const iframeBefore = findIframe();

    const secondOnReady = vi.fn();

    rerender(
      <TransakApplePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={secondOnReady}
      />,
    );

    const iframeAfter = findIframe();

    expect(iframeAfter).toBe(iframeBefore);

    postFromIframe({ event_id: APPLE_PAY_EVENT.READY });

    expect(firstOnReady).not.toHaveBeenCalled();
    expect(secondOnReady).toHaveBeenCalledTimes(1);
  });

  it('remounts when session changes', () => {
    const { rerender } = render(
      <TransakApplePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const firstIframe = findIframe();

    expect(firstIframe).not.toBeNull();

    const nextUrl = 'https://apple-pay-stg.transak.com/?sessionId=xyz';

    rerender(
      <TransakApplePay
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
    vi.mocked(createTransakApplePay).mockClear();
    vi.mocked(useRef).mockReturnValueOnce(Object.defineProperty({ current: null }, 'current', { get: () => null, set: () => undefined }));

    render(
      <TransakApplePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    expect(createTransakApplePay).not.toHaveBeenCalled();
    expect(findIframe()).toBeNull();
  });

  it('swallows a rejected mount', async () => {
    const mount = vi.fn().mockRejectedValue(new Error('mount failed'));

    vi.mocked(createTransakApplePay).mockReturnValueOnce({ mount, unmount: vi.fn() });

    render(
      <TransakApplePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    await vi.waitFor(() => expect(mount).toHaveBeenCalled());
  });

  it('unmounting the component removes the iframe', () => {
    const { unmount } = render(
      <TransakApplePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    unmount();

    expect(findIframe()).toBeNull();
  });
});
