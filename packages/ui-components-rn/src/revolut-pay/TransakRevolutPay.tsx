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

const RETURN_LINK_WAIT_MS = 1000;

const REVOLUT_RETURN_PARAM_PREFIX = '_rp_';

const REVOLUT_HOST_PATTERN = /^https:\/\/([^/?#]+\.)?revolut\.com(?:[/:?#]|$)/i;

export const isRevolutTopFrameLoad = ({ url, isTopFrame }: { url: string; isTopFrame?: boolean }): boolean =>
  isTopFrame !== false && REVOLUT_HOST_PATTERN.test(url);

const getOpenLinkUrl = (message: unknown): string | null => {
  if (message === null || typeof message !== 'object') return null;

  const { event_id: eventId, data } = message as { event_id?: unknown; data?: { url?: unknown } };

  if (eventId !== REVOLUT_PAY_EVENT.OPEN_LINK || typeof data?.url !== 'string') return null;

  return data.url;
};

const decode = (value: string): string => {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return value;
  }
};

export const getRevolutReturnParams = (url: string): Record<string, string> => {
  const query = url.split('#')[0]?.split('?')[1] ?? '';

  return Object.fromEntries(
    query
      .split('&')
      .map((pair): [string, string] => {
        const separatorIndex = pair.indexOf('=');

        return separatorIndex < 0 ? [decode(pair), ''] : [decode(pair.slice(0, separatorIndex)), decode(pair.slice(separatorIndex + 1))];
      })
      .filter(([key]) => key.startsWith(REVOLUT_RETURN_PARAM_PREFIX)),
  );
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
  const returnLinkWaitRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  propsRef.current = { onReady, onClick, onSuccess, onError };

  const uri = useMemo(() => buildRevolutPayUrl({ sessionId, environment, paymentToken, sdkName }), [sessionId, environment, paymentToken]);

  const stopWaitingForReturnLink = useCallback(() => {
    clearTimeout(returnLinkWaitRef.current);
    returnLinkWaitRef.current = undefined;
  }, []);

  const resume = useCallback(
    (returnParams: Record<string, string> = {}) => {
      stopWaitingForReturnLink();

      if (!isLinkOpenRef.current) return;

      isLinkOpenRef.current = false;
      hasLeftAppRef.current = false;
      webViewRef.current?.postMessage(JSON.stringify({ event_id: REVOLUT_PAY_EVENT.RESUME, data: returnParams }));
    },
    [stopWaitingForReturnLink],
  );

  useEffect(() => {
    const appStateSubscription = AppState.addEventListener('change', (status) => {
      if (!isLinkOpenRef.current) return;

      if (status === 'background') {
        hasLeftAppRef.current = true;
        stopWaitingForReturnLink();

        return;
      }

      if (status !== 'active' || !hasLeftAppRef.current) return;

      stopWaitingForReturnLink();
      returnLinkWaitRef.current = setTimeout(() => resume(), RETURN_LINK_WAIT_MS);
    });

    const urlSubscription = Linking.addEventListener('url', ({ url }) => resume(getRevolutReturnParams(url)));

    return () => {
      appStateSubscription.remove();
      urlSubscription.remove();
      stopWaitingForReturnLink();
    };
  }, [resume, stopWaitingForReturnLink]);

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
