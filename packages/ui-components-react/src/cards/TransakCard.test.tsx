/* eslint-disable testing-library/no-node-access */
import { createRef, useRef } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render } from '@testing-library/react';
import { createTransakCard } from '@transak/ui-components';

import { CARD_EVENT } from '@transak/ui-components-core';

import { TransakCard } from './TransakCard';
import type { TransakCardRef } from './TransakCard';

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();

  return { ...actual, useRef: vi.fn(actual.useRef) };
});

vi.mock('@transak/ui-components', { spy: true });

const SESSION_ID = 'abc';
const ENVIRONMENT = 'STAGING';
const UI_MODULE_URL = 'https://card-stg.transak.com/?sessionId=abc';
const UI_MODULE_ORIGIN = 'https://card-stg.transak.com';

const findIframe = () => document.querySelector<HTMLIFrameElement>('iframe[data-transak-ui-module="card"]');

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

describe('<TransakCard>', () => {
  it('renders a container div and mounts an iframe with the session url', () => {
    render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const iframe = findIframe();

    expect(iframe).not.toBeNull();
    expect(iframe?.src).toBe(UI_MODULE_URL);
    expect(iframe?.parentElement).toHaveAttribute('data-transak-ui-module', 'card-container');
    expect(iframe?.parentElement).not.toHaveAttribute('id');
  });

  it('fires onReady when the MFE signals ready', () => {
    const onReady = vi.fn();

    render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
      />,
    );

    postFromIframe({ event_id: CARD_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onChange with card validity state', () => {
    const onChange = vi.fn();

    render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onChange={onChange}
      />,
    );

    postFromIframe({ event_id: CARD_EVENT.READY });
    postFromIframe({
      event_id: CARD_EVENT.CHANGE,
      data: { isValid: false, errorCode: 'BIN_BLOCKED' },
    });

    expect(onChange).toHaveBeenCalledWith({ isValid: false, errorCode: 'BIN_BLOCKED' });
  });

  it('fires onSuccess with the requestId', () => {
    const onSuccess = vi.fn();

    render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onSuccess={onSuccess}
      />,
    );

    postFromIframe({ event_id: CARD_EVENT.READY });
    postFromIframe({
      event_id: CARD_EVENT.SUCCESS,
      data: { requestId: 'req_42' },
    });

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req_42' });
  });

  it('routes error events through onError', () => {
    const onError = vi.fn();

    render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onError={onError}
      />,
    );

    postFromIframe({ event_id: CARD_EVENT.READY });
    postFromIframe({
      event_id: CARD_EVENT.ERROR,
      data: { code: 'PAYMENT_CAPTURE_FAILED' },
    });

    expect(onError).toHaveBeenCalledWith({ code: 'PAYMENT_CAPTURE_FAILED' });
  });

  it('uses the latest callback after a re-render without remounting', () => {
    const firstOnReady = vi.fn();
    const { rerender } = render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={firstOnReady}
      />,
    );

    const iframeBefore = findIframe();

    const secondOnReady = vi.fn();

    rerender(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={secondOnReady}
      />,
    );

    const iframeAfter = findIframe();

    expect(iframeAfter).toBe(iframeBefore);

    postFromIframe({ event_id: CARD_EVENT.READY });

    expect(firstOnReady).not.toHaveBeenCalled();
    expect(secondOnReady).toHaveBeenCalledTimes(1);
  });

  it('remounts when session changes', () => {
    const { rerender } = render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const firstIframe = findIframe();

    expect(firstIframe).not.toBeNull();

    const nextUrl = 'https://card-stg.transak.com/?sessionId=xyz';

    rerender(
      <TransakCard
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
    vi.mocked(createTransakCard).mockClear();
    vi.mocked(useRef).mockReturnValueOnce(Object.defineProperty({ current: null }, 'current', { get: () => null, set: () => undefined }));

    render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    expect(createTransakCard).not.toHaveBeenCalled();
    expect(findIframe()).toBeNull();
  });

  it('swallows a rejected mount', async () => {
    const mount = vi.fn().mockRejectedValue(new Error('mount failed'));

    vi.mocked(createTransakCard).mockReturnValueOnce({ mount, submit: vi.fn(), unmount: vi.fn() });

    render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    await vi.waitFor(() => expect(mount).toHaveBeenCalled());
  });

  it('unmounting the component removes the iframe', () => {
    const { unmount } = render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    unmount();

    expect(findIframe()).toBeNull();
  });

  it('exposes a submit() method on the ref that posts TRANSAK_CARD_SUBMIT to the iframe', () => {
    const ref = createRef<TransakCardRef>();

    render(
      <TransakCard
        ref={ref}
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const iframe = findIframe();

    if (!iframe?.contentWindow) throw new Error('Expected card iframe to be mounted');

    const postMessageSpy = vi.fn();

    Object.defineProperty(iframe.contentWindow, 'postMessage', {
      configurable: true,
      value: postMessageSpy,
    });

    postFromIframe({ event_id: CARD_EVENT.READY });

    act(() => {
      ref.current?.submit();
    });

    expect(postMessageSpy).toHaveBeenCalledWith({ event_id: CARD_EVENT.SUBMIT }, UI_MODULE_ORIGIN);
  });

  it('submit() before ready posts the command without an error', () => {
    const onError = vi.fn();
    const ref = createRef<TransakCardRef>();

    render(
      <TransakCard
        ref={ref}
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onError={onError}
      />,
    );

    const iframe = findIframe();

    if (!iframe?.contentWindow) throw new Error('Expected card iframe to be mounted');

    const postMessageSpy = vi.fn();

    Object.defineProperty(iframe.contentWindow, 'postMessage', {
      configurable: true,
      value: postMessageSpy,
    });

    act(() => {
      ref.current?.submit();
    });

    expect(onError).not.toHaveBeenCalled();
    expect(postMessageSpy).toHaveBeenCalledWith({ event_id: CARD_EVENT.SUBMIT }, UI_MODULE_ORIGIN);
  });
});
