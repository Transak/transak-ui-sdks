import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';

import { REVOLUT_PAY_EVENT } from '@transak/ui-components-core';

import { fireWebViewMessage } from '#test-setup/webview-mock';
import { TransakRevolutPay } from './TransakRevolutPay';

const SESSION_ID = 'abc';
const ENVIRONMENT = 'STAGING';
const UI_MODULE_URL = 'https://revolut-pay-stg.transak.com/?sessionId=abc';

const fire = (data: unknown) => {
  act(() => {
    fireWebViewMessage('transak-webview', JSON.stringify(data));
  });
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<TransakRevolutPay> (RN)', () => {
  it('renders a WebView with the session url', () => {
    render(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const webview = screen.getByTestId('transak-webview');

    expect(webview.getAttribute('data-src')).toBe(UI_MODULE_URL);
  });

  it('adds the paymentToken to the WebView url when given', () => {
    render(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        paymentToken="tok-1"
      />,
    );

    expect(screen.getByTestId('transak-webview').getAttribute('data-src')).toBe(`${UI_MODULE_URL}&paymentToken=tok-1`);
  });

  it('fires onReady when the MFE posts the ready event', () => {
    const onReady = vi.fn();

    render(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
      />,
    );

    fire({ event_id: REVOLUT_PAY_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onClick when the MFE posts the button click event', () => {
    const onClick = vi.fn();

    render(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onClick={onClick}
      />,
    );

    fire({ event_id: REVOLUT_PAY_EVENT.CLICK });

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('fires onSuccess with the requestId', () => {
    const onReady = vi.fn();
    const onSuccess = vi.fn();

    render(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
        onSuccess={onSuccess}
      />,
    );

    fire({ event_id: REVOLUT_PAY_EVENT.READY });
    fire({
      event_id: REVOLUT_PAY_EVENT.SUCCESS,
      data: { requestId: 'req_7' },
    });

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req_7' });
  });

  it('ignores malformed JSON payloads without throwing', () => {
    const onReady = vi.fn();

    render(
      <TransakRevolutPay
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
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={firstOnReady}
      />,
    );

    const secondOnReady = vi.fn();

    rerender(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={secondOnReady}
      />,
    );

    fire({ event_id: REVOLUT_PAY_EVENT.READY });

    expect(firstOnReady).not.toHaveBeenCalled();
    expect(secondOnReady).toHaveBeenCalledTimes(1);
  });

  it('keeps forwarding errors after success', () => {
    const onSuccess = vi.fn();
    const onError = vi.fn();

    render(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onSuccess={onSuccess}
        onError={onError}
      />,
    );

    fire({ event_id: REVOLUT_PAY_EVENT.READY });
    fire({ event_id: REVOLUT_PAY_EVENT.SUCCESS, data: { requestId: 'req-1' } });
    fire({ event_id: REVOLUT_PAY_EVENT.ERROR, data: { code: 'PAYMENT_CAPTURE_FAILED', message: 'Payment declined' } });

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req-1' });
    expect(onError).toHaveBeenCalledWith({ code: 'PAYMENT_CAPTURE_FAILED', message: 'Payment declined' });
  });
});
