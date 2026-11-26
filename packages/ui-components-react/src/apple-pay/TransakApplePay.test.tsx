/* eslint-disable testing-library/no-node-access */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render } from '@testing-library/react';

import { APPLE_PAY_EVENT } from '@transak/ui-components-core';

import { TransakApplePay } from './TransakApplePay';

const SESSION_ID = 'abc';
const ENVIRONMENT = 'STAGING';
const UI_MODULE_URL = 'https://apple-pay-stg.transak.com/?sessionId=abc';
const UI_MODULE_ORIGIN = 'https://apple-pay-stg.transak.com';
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
