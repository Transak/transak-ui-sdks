import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState, Linking } from 'react-native';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';
import { name as sdkName } from 'package.json';
import {
  buildRevolutPayUrl,
  dispatchRevolutPayEvent,
  errorMessageOf,
  REVOLUT_PAY_EVENT,
  translateRevolutPayEvent,
} from '@transak/ui-components-core';
import type { RevolutPayCallbacks, RevolutPayEnvironment } from '@transak/ui-components-core';

export type TransakRevolutPayProps = RevolutPayCallbacks & {
  sessionId: string;
  environment: RevolutPayEnvironment;
  paymentToken?: string;
};

type WebViewHandle = {
  postMessage: (data: string) => void;
};

const LINK_OPEN_FAILED_CODE = 'REVOLUT_PAY_LINK_OPEN_FAILED';

const REVOLUT_HOST_PATTERN = /^https:\/\/([^/?#]+\.)?revolut\.com(?:[/:?#]|$)/i;

export const isRevolutTopFrameLoad = ({ url, isTopFrame }: { url: string; isTopFrame?: boolean }): boolean =>
  isTopFrame !== false && REVOLUT_HOST_PATTERN.test(url);

const getOpenLinkUrl = (message: unknown): string | null => {
  if (message === null || typeof message !== 'object') return null;

  const { event_id: eventId, data } = message as { event_id?: unknown; data?: { url?: unknown } };

  if (eventId !== REVOLUT_PAY_EVENT.OPEN_LINK || typeof data?.url !== 'string') return null;

  return data.url;
};

const parse = (data: string): unknown => {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export function TransakRevolutPay({ sessionId, environment, paymentToken, onReady, onClick, onSuccess, onError }: TransakRevolutPayProps) {
  const webViewRef = useRef<WebViewHandle>(null);
  const propsRef = useRef({ onReady, onClick, onSuccess, onError });
  const isLinkOpenRef = useRef(false);
  const hasLeftAppRef = useRef(false);

  propsRef.current = { onReady, onClick, onSuccess, onError };

  const uri = useMemo(() => buildRevolutPayUrl({ sessionId, environment, paymentToken, sdkName }), [sessionId, environment, paymentToken]);

  const resume = useCallback(() => {
    if (!isLinkOpenRef.current) return;

    isLinkOpenRef.current = false;
    hasLeftAppRef.current = false;
    webViewRef.current?.postMessage(JSON.stringify({ event_id: REVOLUT_PAY_EVENT.RESUME, data: {} }));
  }, []);

  useEffect(() => {
    const appStateSubscription = AppState.addEventListener('change', (status) => {
      if (!isLinkOpenRef.current) return;

      if (status === 'background') {
        hasLeftAppRef.current = true;

        return;
      }

      if (status === 'active' && hasLeftAppRef.current) resume();
    });

    const urlSubscription = Linking.addEventListener('url', resume);

    return () => {
      appStateSubscription.remove();
      urlSubscription.remove();
    };
  }, [resume]);

  const openLink = (url: string) => {
    isLinkOpenRef.current = true;
    hasLeftAppRef.current = false;

    Linking.openURL(url).catch((error: unknown) => {
      resume();
      propsRef.current.onError?.({ code: LINK_OPEN_FAILED_CODE, message: errorMessageOf(error) });
    });
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    const parsed = parse(event.nativeEvent.data);
    const openLinkUrl = getOpenLinkUrl(parsed);

    if (openLinkUrl !== null) {
      openLink(openLinkUrl);

      return;
    }

    const translated = translateRevolutPayEvent(parsed);

    if (translated === null) return;

    dispatchRevolutPayEvent(translated, propsRef.current);
  };

  return (
    <WebView
      ref={webViewRef as React.RefObject<WebView>}
      source={{ uri }}
      onMessage={handleMessage}
      onShouldStartLoadWithRequest={(request) => !isRevolutTopFrameLoad(request)}
      style={{ flex: 1, backgroundColor: 'transparent' }}
    />
  );
}
