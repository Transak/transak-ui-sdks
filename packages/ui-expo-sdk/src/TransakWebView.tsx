import { createElement, forwardRef } from 'react';
import { Alert } from 'react-native';
import type { WebViewMessageEvent } from 'react-native-webview';
import { WebView } from 'react-native-webview';
import * as WebBrowser from 'expo-web-browser';
import { generateGlobalTransakUrl } from 'Utils/generate-global-transak-url';
import { Events } from 'Constants/events';
import type { TransakWebViewInputs } from 'Types/sdk-config.types';
import type { EventTypes } from 'Types/events.types';

const PLAID_URL_PATTERN = /^https:\/\/secure\.plaid\.com(?:[/?#]|$)/;

const TransakWebView = forwardRef<WebView, TransakWebViewInputs>(({ transakConfig, onTransakEvent, ...webviewProps }, ref) => {
  const transakUrl = generateGlobalTransakUrl(transakConfig);
  const currentWebviewProps = { ...webviewProps };

  delete currentWebviewProps.sharedCookiesEnabled;
  delete currentWebviewProps.injectedJavaScript;
  delete currentWebviewProps.injectedJavaScriptBeforeContentLoaded;
  delete currentWebviewProps.onMessage;
  delete currentWebviewProps.mediaPlaybackRequiresUserAction;

  const openInAppBrowser = async (url: string) => {
    try {
      await WebBrowser.openBrowserAsync(url, {
        toolbarColor: transakConfig.themeColor ? `#${transakConfig.themeColor}` : '#2575fc',
        controlsColor: '#ffffff',
        dismissButtonStyle: 'done',
        readerMode: false,
        enableBarCollapsing: false,
        showTitle: false,
      });
    } catch (error) {
      if (error instanceof Error) {
        Alert.alert(error.message);
      }
    }
  };

  const onMessageHandler = (event: WebViewMessageEvent) => {
    if (webviewProps.onMessage) {
      webviewProps.onMessage(event);
    }

    const { data } = event.nativeEvent || {};

    if (data?.includes('/googlepay')) {
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      openInAppBrowser(data.replace('isWebView', 'useAsExternalPayment'));

      return;
    }

    if (data && PLAID_URL_PATTERN.test(data)) {
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      openInAppBrowser(data);

      return;
    }

    if (onTransakEvent) {
      try {
        const parsedData = JSON.parse(data) as EventTypes;

        if (parsedData.event_id && Object.values(Events).includes(parsedData.event_id)) {
          const { event_id: eventId, data: eventData } = parsedData || {};

          onTransakEvent(eventId, eventData);
        }
      } catch (error) {
        throw new Error('Invalid transak event');
      }
    }
  };

  return createElement(WebView, {
    ...currentWebviewProps,
    ref,
    originWhitelist: ['*'],
    source: { uri: transakUrl },
    enableApplePay: true,
    allowsInlineMediaPlayback: true,
    mediaPlaybackRequiresUserAction: false,
    onMessage: onMessageHandler,
    paymentRequestEnabled: true,
    javaScriptEnabled: true,
  });
});

export { TransakWebView };
