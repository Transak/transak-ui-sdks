import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';

import { APPLE_PAY_EVENT } from '@transak/ui-components-core';

import { fireWebViewMessage } from '#test-setup/webview-mock';
import { TransakApplePay } from './TransakApplePay';

const UI_MODULE_URL = 'https://apple-pay-local.transak.com:5020/?sessionId=abc';

const fire = (data: unknown) => {
  act(() => {
    fireWebViewMessage('transak-webview', JSON.stringify(data));
  });
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<TransakApplePay> (RN)', () => {
  it('renders a WebView with the session uiModuleUrl', () => {
    render(<TransakApplePay session={{ uiModuleUrl: UI_MODULE_URL }} />);

    const webview = screen.getByTestId('transak-webview');

    expect(webview.getAttribute('data-src')).toBe(UI_MODULE_URL);
  });

  it('fires onReady when the MFE posts the ready event', () => {
    const onReady = vi.fn();

    render(
      <TransakApplePay
        session={{ uiModuleUrl: UI_MODULE_URL }}
        onReady={onReady}
      />,
    );

    fire({ event_id: APPLE_PAY_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onPaymentCaptured with the requestId', () => {
    const onReady = vi.fn();
    const onPaymentCaptured = vi.fn();

    render(
      <TransakApplePay
        session={{ uiModuleUrl: UI_MODULE_URL }}
        onReady={onReady}
        onPaymentCaptured={onPaymentCaptured}
      />,
    );

    fire({ event_id: APPLE_PAY_EVENT.READY });
    fire({
      event_id: APPLE_PAY_EVENT.PAYMENT_CAPTURED,
      data: { requestId: 'req_7' },
    });

    expect(onPaymentCaptured).toHaveBeenCalledWith({ requestId: 'req_7' });
  });

  it('ignores malformed JSON payloads without throwing', () => {
    const onReady = vi.fn();

    render(
      <TransakApplePay
        session={{ uiModuleUrl: UI_MODULE_URL }}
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
      <TransakApplePay
        session={{ uiModuleUrl: UI_MODULE_URL }}
        onReady={firstOnReady}
      />,
    );

    const secondOnReady = vi.fn();

    rerender(
      <TransakApplePay
        session={{ uiModuleUrl: UI_MODULE_URL }}
        onReady={secondOnReady}
      />,
    );

    fire({ event_id: APPLE_PAY_EVENT.READY });

    expect(firstOnReady).not.toHaveBeenCalled();
    expect(secondOnReady).toHaveBeenCalledTimes(1);
  });
});
