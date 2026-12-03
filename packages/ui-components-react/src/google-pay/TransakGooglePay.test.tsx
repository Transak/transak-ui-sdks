/* eslint-disable testing-library/no-node-access */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render } from '@testing-library/react';
import { useRef } from 'react';
import { createTransakGooglePay } from '@transak/ui-components';

import { GOOGLE_PAY_EVENT } from '@transak/ui-components-core';

import { TransakGooglePay } from './TransakGooglePay';

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();

  return { ...actual, useRef: vi.fn(actual.useRef) };
});

vi.mock('@transak/ui-components', { spy: true });

const SESSION_ID = 'abc';
const ENVIRONMENT = 'STAGING';
const UI_MODULE_URL = 'https://google-pay-stg.transak.com/?sessionId=abc';
const UI_MODULE_ORIGIN = 'https://google-pay-stg.transak.com';

const findIframe = () => document.querySelector<HTMLIFrameElement>('iframe[data-transak-ui-module="google-pay"]');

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

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<TransakGooglePay>', () => {
  it('renders a container div and mounts an iframe with the session url', () => {
    render(
      <TransakGooglePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const iframe = findIframe();

    expect(iframe).not.toBeNull();
    expect(iframe?.src).toBe(UI_MODULE_URL);
    expect(iframe?.parentElement).toHaveAttribute('data-transak-ui-module', 'google-pay-container');
    expect(iframe?.parentElement).not.toHaveAttribute('id');
  });

  it('fires onReady when the MFE signals ready', () => {
    const onReady = vi.fn();

    render(
      <TransakGooglePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
      />,
    );

    postFromIframe({ event_id: GOOGLE_PAY_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onClick when the MFE signals a button click', () => {
    const onClick = vi.fn();

    render(
      <TransakGooglePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onClick={onClick}
      />,
    );

    postFromIframe({ event_id: GOOGLE_PAY_EVENT.CLICK });

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('fires onSuccess with the requestId', () => {
    const onSuccess = vi.fn();

    render(
      <TransakGooglePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onSuccess={onSuccess}
      />,
    );

    postFromIframe({ event_id: GOOGLE_PAY_EVENT.READY });
    postFromIframe({ event_id: GOOGLE_PAY_EVENT.SUCCESS, data: { requestId: 'req_42' } });

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req_42' });
  });

  it('routes error events through onError', () => {
    const onError = vi.fn();

    render(
      <TransakGooglePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onError={onError}
      />,
    );

    postFromIframe({ event_id: GOOGLE_PAY_EVENT.READY });
    postFromIframe({ event_id: GOOGLE_PAY_EVENT.ERROR, data: { code: 'PAYMENT_CAPTURE_FAILED' } });

    expect(onError).toHaveBeenCalledWith({ code: 'PAYMENT_CAPTURE_FAILED' });
  });

  it('uses the latest callback after a re-render without remounting', () => {
    const firstOnReady = vi.fn();
    const { rerender } = render(
      <TransakGooglePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={firstOnReady}
      />,
    );

    const iframeBefore = findIframe();

    const secondOnReady = vi.fn();

    rerender(
      <TransakGooglePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={secondOnReady}
      />,
    );

    const iframeAfter = findIframe();

    expect(iframeAfter).toBe(iframeBefore);

    postFromIframe({ event_id: GOOGLE_PAY_EVENT.READY });

    expect(firstOnReady).not.toHaveBeenCalled();
    expect(secondOnReady).toHaveBeenCalledTimes(1);
  });

  it('remounts when session changes', () => {
    const { rerender } = render(
      <TransakGooglePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const firstIframe = findIframe();

    expect(firstIframe).not.toBeNull();

    const nextUrl = 'https://google-pay-stg.transak.com/?sessionId=xyz';

    rerender(
      <TransakGooglePay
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
    vi.mocked(createTransakGooglePay).mockClear();
    vi.mocked(useRef).mockReturnValueOnce(Object.defineProperty({ current: null }, 'current', { get: () => null, set: () => undefined }));

    render(
      <TransakGooglePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    expect(createTransakGooglePay).not.toHaveBeenCalled();
    expect(findIframe()).toBeNull();
  });

  it('swallows a rejected mount', async () => {
    const mount = vi.fn().mockRejectedValue(new Error('mount failed'));

    vi.mocked(createTransakGooglePay).mockReturnValueOnce({ mount, unmount: vi.fn() });

    render(
      <TransakGooglePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    await vi.waitFor(() => expect(mount).toHaveBeenCalled());
  });

  it('unmounting the component removes the iframe', () => {
    const { unmount } = render(
      <TransakGooglePay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    unmount();

    expect(findIframe()).toBeNull();
  });
});
