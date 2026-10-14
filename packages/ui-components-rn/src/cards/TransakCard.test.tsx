import { createRef } from 'react';
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CARD_EVENT } from '@transak/ui-components-core';

import { fireWebViewMessage, getWebViewPostedMessages } from '#test-setup/webview-mock';
import { TransakCard } from './TransakCard';
import type { TransakCardRef } from './TransakCard';

const SESSION_ID = 'abc';
const ENVIRONMENT = 'STAGING';
const UI_MODULE_URL = 'https://card-stg.transak.com/?sessionId=abc';

const fire = (data: unknown) => {
  act(() => {
    fireWebViewMessage('transak-webview', JSON.stringify(data));
  });
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<TransakCard> (RN)', () => {
  it('renders a WebView with the session url', () => {
    render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const webview = screen.getByTestId('transak-webview');

    expect(webview.getAttribute('data-src')).toBe(UI_MODULE_URL);
  });

  it('fires onReady when the MFE posts the ready event', () => {
    const onReady = vi.fn();

    render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
      />,
    );

    fire({ event_id: CARD_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onChange with card validation payload', () => {
    const onReady = vi.fn();
    const onChange = vi.fn();

    render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
        onChange={onChange}
      />,
    );

    fire({ event_id: CARD_EVENT.READY });
    fire({
      event_id: CARD_EVENT.CHANGE,
      data: { isValid: false, errorCode: 'CARD_INVALID' },
    });

    expect(onChange).toHaveBeenCalledWith({ isValid: false, errorCode: 'CARD_INVALID' });
  });

  it('fires onSuccess with the requestId', () => {
    const onReady = vi.fn();
    const onSuccess = vi.fn();

    render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
        onSuccess={onSuccess}
      />,
    );

    fire({ event_id: CARD_EVENT.READY });
    fire({
      event_id: CARD_EVENT.SUCCESS,
      data: { requestId: 'req_7' },
    });

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req_7' });
  });

  it('fires onError with error payload', () => {
    const onReady = vi.fn();
    const onError = vi.fn();

    render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
        onError={onError}
      />,
    );

    fire({ event_id: CARD_EVENT.READY });
    fire({
      event_id: CARD_EVENT.ERROR,
      data: { code: 'PAYMENT_CAPTURE_FAILED' },
    });

    expect(onError).toHaveBeenCalledWith({ code: 'PAYMENT_CAPTURE_FAILED' });
  });

  it('ignores malformed JSON payloads without throwing', () => {
    const onReady = vi.fn();

    render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
      />,
    );

    expect(() => {
      act(() => {
        fireWebViewMessage('transak-webview', 'not-json');
      });
    }).not.toThrow();
    expect(onReady).not.toHaveBeenCalled();
  });

  it('uses the latest callback after a re-render', () => {
    const firstOnReady = vi.fn();
    const { rerender } = render(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={firstOnReady}
      />,
    );

    const secondOnReady = vi.fn();

    rerender(
      <TransakCard
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={secondOnReady}
      />,
    );

    fire({ event_id: CARD_EVENT.READY });

    expect(firstOnReady).not.toHaveBeenCalled();
    expect(secondOnReady).toHaveBeenCalledTimes(1);
  });

  it('sends submit before ready without an error', () => {
    const ref = createRef<TransakCardRef>();
    const onError = vi.fn();

    render(
      <TransakCard
        ref={ref}
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onError={onError}
      />,
    );

    act(() => {
      ref.current?.submit();
    });

    expect(onError).not.toHaveBeenCalled();
    expect(getWebViewPostedMessages('transak-webview')).toEqual([JSON.stringify({ event_id: CARD_EVENT.SUBMIT })]);
  });

  it('sends submit event to webview through ref after ready', () => {
    const ref = createRef<TransakCardRef>();

    render(
      <TransakCard
        ref={ref}
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    fire({ event_id: CARD_EVENT.READY });

    act(() => {
      ref.current?.submit();
    });

    expect(getWebViewPostedMessages('transak-webview')).toEqual([JSON.stringify({ event_id: CARD_EVENT.SUBMIT })]);
  });

  it('keeps relaying changes and submit after an error', () => {
    const ref = createRef<TransakCardRef>();
    const onChange = vi.fn();
    const onError = vi.fn();

    render(
      <TransakCard
        ref={ref}
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onChange={onChange}
        onError={onError}
      />,
    );

    fire({ event_id: CARD_EVENT.READY });
    fire({ event_id: CARD_EVENT.ERROR, data: { code: 'PAYMENT_CAPTURE_FAILED' } });
    fire({ event_id: CARD_EVENT.CHANGE, data: { isValid: true } });

    act(() => {
      ref.current?.submit();
    });

    expect(onError).toHaveBeenCalledWith({ code: 'PAYMENT_CAPTURE_FAILED' });
    expect(onChange).toHaveBeenCalledWith({ isValid: true });
    expect(getWebViewPostedMessages('transak-webview')).toContain(JSON.stringify({ event_id: CARD_EVENT.SUBMIT }));
  });
});
