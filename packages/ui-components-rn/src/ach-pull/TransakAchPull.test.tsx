import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';

import { ACH_PULL_EVENT } from '@transak/ui-components-core';

import { fireWebViewMessage, fireWebViewOpenWindow } from '#test-setup/webview-mock';
import { openAuthSessionAsync, openBrowserAsync } from '#test-setup/expo-web-browser-mock';
import { TRANSAK_INTERNAL_EVENT } from './redirect-url-event';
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

  it('opens the OAuth target in an auth session using the redirect url posted by the web layer', () => {
    render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    fire({ event_id: TRANSAK_INTERNAL_EVENT.TRANSAK_ACH_PULL_REDIRECT_URL, data: { redirectURL: REDIRECT_URL } });

    act(() => {
      fireWebViewOpenWindow('transak-webview', OAUTH_URL);
    });

    expect(openAuthSessionAsync).toHaveBeenCalledTimes(1);
    expect(openAuthSessionAsync).toHaveBeenCalledWith(OAUTH_URL, REDIRECT_URL, { createTask: false });
  });

  it('falls back to the in-app browser when the web layer posted no redirect url', () => {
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
    expect(openBrowserAsync).toHaveBeenCalledWith(OAUTH_URL);
    expect(openAuthSessionAsync).not.toHaveBeenCalled();
  });

  it('does not treat the redirect url event as an ACH pull state transition', () => {
    const onReady = vi.fn();

    render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
      />,
    );

    fire({ event_id: TRANSAK_INTERNAL_EVENT.TRANSAK_ACH_PULL_REDIRECT_URL, data: { redirectURL: REDIRECT_URL } });

    expect(onReady).not.toHaveBeenCalled();
  });

  it('discards the stored redirect url when the session changes', () => {
    const { rerender } = render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    fire({ event_id: TRANSAK_INTERNAL_EVENT.TRANSAK_ACH_PULL_REDIRECT_URL, data: { redirectURL: REDIRECT_URL } });

    rerender(
      <TransakAchPull
        sessionId="def"
        environment={ENVIRONMENT}
      />,
    );

    act(() => {
      fireWebViewOpenWindow('transak-webview', OAUTH_URL);
    });

    expect(openBrowserAsync).toHaveBeenCalledWith(OAUTH_URL);
    expect(openAuthSessionAsync).not.toHaveBeenCalled();
  });

  it('reports OAUTH_LAUNCH_FAILED when the auth session cannot be opened', async () => {
    const onError = vi.fn();

    openAuthSessionAsync.mockRejectedValueOnce(new Error('no browser'));

    render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onError={onError}
      />,
    );

    fire({ event_id: TRANSAK_INTERNAL_EVENT.TRANSAK_ACH_PULL_REDIRECT_URL, data: { redirectURL: REDIRECT_URL } });

    act(() => {
      fireWebViewOpenWindow('transak-webview', OAUTH_URL);
    });

    await vi.waitFor(() => {
      expect(onError).toHaveBeenCalledWith({ code: 'OAUTH_LAUNCH_FAILED' });
    });
  });

  it('reports OAUTH_LAUNCH_FAILED when the fallback browser cannot be opened', async () => {
    const onError = vi.fn();

    openBrowserAsync.mockRejectedValueOnce(new Error('no browser'));

    render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onError={onError}
      />,
    );

    act(() => {
      fireWebViewOpenWindow('transak-webview', OAUTH_URL);
    });

    await vi.waitFor(() => {
      expect(onError).toHaveBeenCalledWith({ code: 'OAUTH_LAUNCH_FAILED' });
    });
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
