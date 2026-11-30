import { createElement, forwardRef, useRef } from 'react';
import { Alert, Linking } from 'react-native';
import type { WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import { WebView } from 'react-native-webview';
import { InAppBrowser } from 'react-native-inappbrowser-reborn';
import { generateGlobalTransakUrl } from 'Utils/generate-global-transak-url';
import { parseAchRedirectUrl } from 'Utils/parse-ach-redirect-url';
import { Events } from 'Constants/events';
import type { TransakWebViewInputs } from 'Types/sdk-config.types';
import type { EventTypes } from 'Types/events.types';

type WebViewOpenWindowEvent = Parameters<NonNullable<WebViewProps['onOpenWindow']>>[0];

const TransakWebView = forwardRef<WebView, TransakWebViewInputs>(({ transakConfig, onTransakEvent, ...webviewProps }, ref) => {
  const transakUrl = generateGlobalTransakUrl(transakConfig);
  const currentWebviewProps = { ...webviewProps };

  delete currentWebviewProps.sharedCookiesEnabled;
  delete currentWebviewProps.injectedJavaScript;
  delete currentWebviewProps.injectedJavaScriptBeforeContentLoaded;
  delete currentWebviewProps.onMessage;
  delete currentWebviewProps.mediaPlaybackRequiresUserAction;

  const achRedirectUrlRef = useRef<string | null>(null);

  const browserOptions = {
    // Android Properties
    showTitle: false,
    toolbarColor: transakConfig.themeColor ? `#${transakConfig.themeColor}` : '#2575fc',
    secondaryToolbarColor: '#ffffff',
    enableUrlBarHiding: true,
    enableDefaultShare: false,
    forceCloseOnRedirection: false,
    hasBackButton: false,
    showInRecents: false,
    includeReferrer: true,
    // iOS Properties
    dismissButtonStyle: 'done',
    preferredBarTintColor: transakConfig.themeColor ? `#${transakConfig.themeColor}` : '#2575fc',
    preferredControlTintColor: '#ffffff',
    readerMode: false,
    animated: true,
    modalPresentationStyle: 'fullScreen',
    modalTransitionStyle: 'coverVertical',
    modalEnabled: true,
    enableBarCollapsing: false,
  } as const;

  const openInAppBrowser = async (url: string) => {
    try {
      if (await InAppBrowser.isAvailable()) {
        await InAppBrowser.open(url, browserOptions);
      } else {
        await Linking.openURL(url);
      }
    } catch (error) {
      if (error instanceof Error) {
        Alert.alert(error.message);
      }
    }
  };

  const openAchOAuthBrowser = async (url: string, redirectUrl: string) => {
    try {
      await InAppBrowser.openAuth(url, redirectUrl, browserOptions);
    } catch (error) {
      if (error instanceof Error) {
        Alert.alert(error.message);
      }
    }
  };

  const onOpenWindowHandler = (event: WebViewOpenWindowEvent) => {
    const { targetUrl } = event.nativeEvent;
    const redirectUrl = achRedirectUrlRef.current;

    if (redirectUrl) {
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      openAchOAuthBrowser(targetUrl, redirectUrl);

      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    openInAppBrowser(targetUrl);
  };

  const onMessageHandler = (event: WebViewMessageEvent) => {
    if (webviewProps.onMessage) {
      webviewProps.onMessage(event);
    }

    const { data } = event.nativeEvent || {};

    const achRedirectUrl = data ? parseAchRedirectUrl(data) : null;

    if (achRedirectUrl) {
      achRedirectUrlRef.current = achRedirectUrl;

      return;
    }

    if (data?.includes('/googlepay')) {
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      openInAppBrowser(data.replace('isWebView', 'useAsExternalPayment'));

      return;
    }

    if (data?.startsWith('https://secure.plaid.com')) {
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
    onOpenWindow: onOpenWindowHandler,
  });
});

export { TransakWebView };
