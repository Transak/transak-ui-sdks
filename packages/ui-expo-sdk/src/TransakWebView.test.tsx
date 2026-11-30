import { createElement, createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Alert } from 'react-native';
import type { WebView, WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import * as WebBrowser from 'expo-web-browser';
import packageJson from 'package.json';
import { Events } from 'Constants/events';
import { InternalEvents } from 'Constants/internal-events';
import type { OnTransakEvent, TransakConfig } from 'Types/sdk-config.types';
import { TransakWebView } from './TransakWebView';
import { getLastWebViewProps, resetWebViewMock } from './test-setup/webview-mock';

const WIDGET_URL = 'https://global.transak.com?apiKey=key';
const PLAID_URL = 'https://secure.plaid.com/link';
const BROWSER_OPTIONS = {
  toolbarColor: '#2575fc',
  controlsColor: '#ffffff',
  dismissButtonStyle: 'done',
  readerMode: false,
  enableBarCollapsing: false,
  showTitle: false,
};

type RenderOptions = {
  transakConfig?: TransakConfig;
  onTransakEvent?: OnTransakEvent;
} & WebViewProps;

const renderWebView = ({ transakConfig = { widgetUrl: WIDGET_URL }, onTransakEvent = vi.fn(), ...webviewProps }: RenderOptions = {}) =>
  render(createElement(TransakWebView, { ...webviewProps, transakConfig, onTransakEvent }));

const webViewProps = () => getLastWebViewProps() as unknown as WebViewProps;

const sendMessage = (data: string) => webViewProps().onMessage?.({ nativeEvent: { data } } as WebViewMessageEvent);

const openWindow = (targetUrl: string) =>
  webViewProps().onOpenWindow?.({ nativeEvent: { targetUrl } } as Parameters<NonNullable<WebViewProps['onOpenWindow']>>[0]);

describe('TransakWebView', () => {
  beforeEach(() => {
    resetWebViewMock();
    vi.mocked(Alert.alert).mockReset();
    vi.mocked(WebBrowser.openBrowserAsync)
      .mockReset()
      .mockResolvedValue({ type: 'opened' } as WebBrowser.WebBrowserResult);
    vi.mocked(WebBrowser.openAuthSessionAsync).mockReset().mockResolvedValue({ type: 'success', url: '' });
  });

  it('loads the widget URL with the SDK name and version', () => {
    renderWebView();

    const url = new URL(screen.getByTestId('transak-webview').dataset.src ?? '');

    expect(url.searchParams.get('apiKey')).toBe('key');
    expect(url.searchParams.get('sdkName')).toBe(packageJson.name);
    expect(url.searchParams.get('sdkVersion')).toBe(packageJson.version);
  });

  it('sets the WebView props the widget needs', () => {
    renderWebView();

    expect(webViewProps()).toMatchObject({
      originWhitelist: ['*'],
      enableApplePay: true,
      allowsInlineMediaPlayback: true,
      mediaPlaybackRequiresUserAction: false,
      paymentRequestEnabled: true,
      javaScriptEnabled: true,
    });
  });

  it('passes partner props through and drops the ones the SDK controls', () => {
    renderWebView({
      testID: 'partner-webview',
      sharedCookiesEnabled: true,
      injectedJavaScript: 'partner()',
      injectedJavaScriptBeforeContentLoaded: 'partner()',
      mediaPlaybackRequiresUserAction: true,
    });

    const props = webViewProps() as Record<string, unknown>;

    expect(props.testID).toBe('partner-webview');
    expect(props).not.toHaveProperty('sharedCookiesEnabled');
    expect(props).not.toHaveProperty('injectedJavaScript');
    expect(props).not.toHaveProperty('injectedJavaScriptBeforeContentLoaded');
    expect(props.mediaPlaybackRequiresUserAction).toBe(false);
  });

  it('forwards the ref to the WebView', () => {
    const ref = createRef<WebView>();

    render(
      <TransakWebView
        ref={ref}
        transakConfig={{ widgetUrl: WIDGET_URL }}
        onTransakEvent={vi.fn()}
      />,
    );

    expect(ref.current).toHaveProperty('postMessage');
  });

  it('throws for an invalid widget URL', () => {
    expect(() => renderWebView({ transakConfig: { widgetUrl: 'invalid' } })).toThrow('widgetUrl is required and must be valid URL!');
  });

  it('calls the partner onMessage handler', () => {
    const onMessage = vi.fn();

    renderWebView({ onMessage });
    sendMessage(JSON.stringify({ event_id: Events.TRANSAK_ORDER_CREATED }));

    expect(onMessage).toHaveBeenCalledWith({ nativeEvent: { data: JSON.stringify({ event_id: Events.TRANSAK_ORDER_CREATED }) } });
  });

  it('reports Transak events with their data', () => {
    const onTransakEvent = vi.fn();

    renderWebView({ onTransakEvent });
    sendMessage(JSON.stringify({ event_id: Events.TRANSAK_ORDER_SUCCESSFUL, data: { id: 'order' } }));

    expect(onTransakEvent).toHaveBeenCalledWith(Events.TRANSAK_ORDER_SUCCESSFUL, { id: 'order' });
  });

  it.each([
    ['an unknown event', JSON.stringify({ event_id: 'UNKNOWN' })],
    ['a message without an event id', JSON.stringify({ data: {} })],
  ])('ignores %s', (_, data) => {
    const onTransakEvent = vi.fn();

    renderWebView({ onTransakEvent });
    sendMessage(data);

    expect(onTransakEvent).not.toHaveBeenCalled();
  });

  it('throws for a message that is not JSON', () => {
    renderWebView();

    expect(() => sendMessage('not json')).toThrow('Invalid transak event');
  });

  it('throws for a message without a native event', () => {
    renderWebView();

    expect(() => webViewProps().onMessage?.({} as WebViewMessageEvent)).toThrow('Invalid transak event');
  });

  it('ignores messages without an onTransakEvent handler', () => {
    render(
      <TransakWebView
        transakConfig={{ widgetUrl: WIDGET_URL }}
        onTransakEvent={undefined as unknown as OnTransakEvent}
      />,
    );

    expect(() => sendMessage('not json')).not.toThrow();
  });

  it('opens Google Pay in the browser as an external payment', async () => {
    const onTransakEvent = vi.fn();

    renderWebView({ onTransakEvent });
    sendMessage('https://global.transak.com/googlepay?isWebView=true');

    await vi.waitFor(() =>
      expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith('https://global.transak.com/googlepay?useAsExternalPayment=true', BROWSER_OPTIONS),
    );
    expect(onTransakEvent).not.toHaveBeenCalled();
  });

  it('opens Plaid in the browser', async () => {
    renderWebView();

    sendMessage(PLAID_URL);

    await vi.waitFor(() => expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(PLAID_URL, BROWSER_OPTIONS));
  });

  it('uses the theme color for the browser', async () => {
    renderWebView({ transakConfig: { widgetUrl: WIDGET_URL, themeColor: 'ff0000' } });

    sendMessage(PLAID_URL);

    await vi.waitFor(() => {
      expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(PLAID_URL, expect.objectContaining({ toolbarColor: '#ff0000' }));
    });
  });

  it('opens new windows in the browser', async () => {
    renderWebView();

    openWindow(PLAID_URL);

    await vi.waitFor(() => expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(PLAID_URL, BROWSER_OPTIONS));
  });

  it('alerts when the browser fails to open', async () => {
    vi.mocked(WebBrowser.openBrowserAsync).mockRejectedValue(new Error('Browser failed'));
    renderWebView();

    openWindow(PLAID_URL);

    await vi.waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Browser failed'));
  });

  it('does not alert for a browser failure that is not an Error', async () => {
    vi.mocked(WebBrowser.openBrowserAsync).mockRejectedValue('failed');
    renderWebView();

    openWindow(PLAID_URL);

    await vi.waitFor(() => expect(WebBrowser.openBrowserAsync).toHaveBeenCalled());
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  describe('ACH pull redirect', () => {
    const REDIRECT_URL = 'partnerapp://ach';
    const BANK_URL = 'https://bank.example.com/oauth';

    const sendAchRedirect = () =>
      sendMessage(JSON.stringify({ event_id: InternalEvents.TRANSAK_ACH_PULL_REDIRECT_URL, data: { redirectURL: REDIRECT_URL } }));

    it('opens the next window as an auth session that returns to the redirect URL', async () => {
      const onTransakEvent = vi.fn();

      renderWebView({ onTransakEvent });
      sendAchRedirect();
      openWindow(BANK_URL);

      await vi.waitFor(() => expect(WebBrowser.openAuthSessionAsync).toHaveBeenCalledWith(BANK_URL, REDIRECT_URL, { createTask: false }));
      expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
      expect(onTransakEvent).not.toHaveBeenCalled();
    });

    it('alerts when the auth session fails', async () => {
      vi.mocked(WebBrowser.openAuthSessionAsync).mockRejectedValue(new Error('Auth failed'));
      renderWebView();
      sendAchRedirect();

      openWindow(BANK_URL);

      await vi.waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Auth failed'));
    });

    it('does not alert for an auth session failure that is not an Error', async () => {
      vi.mocked(WebBrowser.openAuthSessionAsync).mockRejectedValue('failed');
      renderWebView();
      sendAchRedirect();

      openWindow(BANK_URL);

      await vi.waitFor(() => expect(WebBrowser.openAuthSessionAsync).toHaveBeenCalled());
      expect(Alert.alert).not.toHaveBeenCalled();
    });
  });
});
