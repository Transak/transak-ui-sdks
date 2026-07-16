import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';

import { ACH_PULL_EVENT } from '@transak/ui-components-core';

import { fireWebViewMessage, fireWebViewOpenWindow } from '#test-setup/webview-mock';
import { emitUrl } from '#test-setup/react-native-mock';
import { openBrowserAsync, dismissBrowser } from '#test-setup/expo-web-browser-mock';
import { TransakAchPull } from './TransakAchPull';

const SESSION_ID = 'abc';
const ENVIRONMENT = 'STAGING';
const UI_MODULE_URL = 'https://ach-pull-stg.transak.com/?sessionId=abc';
const OAUTH_URL = 'https://bank.example/oauth';
const REDIRECT_URL = 'transaktest://ach-pull-return';

const fire = (data: unknown) => {
  act(() => {
    fireWebViewMessage('transak-webview', JSON.stringify(data));
  });
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<TransakAchPull> (RN)', () => {
  it('renders a WebView with the session url', () => {
    render(
      <TransakAchPull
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
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
      />,
    );

    fire({ event_id: ACH_PULL_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onSuccess with the requestId', () => {
    const onReady = vi.fn();
    const onSuccess = vi.fn();

    render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
        onSuccess={onSuccess}
      />,
    );

    fire({ event_id: ACH_PULL_EVENT.READY });
    fire({
      event_id: ACH_PULL_EVENT.SUCCESS,
      data: { requestId: 'req_7' },
    });

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req_7' });
  });

  it('fires onClose when the widget is dismissed', () => {
    const onReady = vi.fn();
    const onClose = vi.fn();

    render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
        onClose={onClose}
      />,
    );

    fire({ event_id: ACH_PULL_EVENT.READY });
    fire({ event_id: ACH_PULL_EVENT.CLOSED });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ignores malformed JSON payloads without throwing', () => {
    const onReady = vi.fn();

    render(
      <TransakAchPull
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

  it('opens the OAuth target in the in-app browser when the WebView requests a new window', () => {
    render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    act(() => {
      fireWebViewOpenWindow('transak-webview', OAUTH_URL);
    });

    expect(openBrowserAsync).toHaveBeenCalledTimes(1);
    expect(openBrowserAsync.mock.calls[0][0]).toBe(OAUTH_URL);
  });

  it('dismisses the in-app browser when the return deeplink fires', () => {
    render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    act(() => {
      emitUrl(`${REDIRECT_URL}?connectionId=conn_1`);
    });

    expect(dismissBrowser).toHaveBeenCalledTimes(1);
  });

  it('uses the latest callback after a re-render', () => {
    const firstOnReady = vi.fn();
    const { rerender } = render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={firstOnReady}
      />,
    );

    const secondOnReady = vi.fn();

    rerender(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={secondOnReady}
      />,
    );

    fire({ event_id: ACH_PULL_EVENT.READY });

    expect(firstOnReady).not.toHaveBeenCalled();
    expect(secondOnReady).toHaveBeenCalledTimes(1);
  });
});
