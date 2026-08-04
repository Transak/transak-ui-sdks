import { useEffect, useMemo, useRef } from 'react';
import { openAuthSessionAsync, openBrowserAsync } from 'expo-web-browser';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import { buildAchPullUrl, createAchPullStateMachine, translateAchPullEvent } from '@transak/ui-components-core';
import type { AchPullCallbacks, AchPullEnvironment } from '@transak/ui-components-core';
import { translateRedirectUrlEvent } from './redirect-url-event';

type WebViewOpenWindowEvent = Parameters<NonNullable<WebViewProps['onOpenWindow']>>[0];

export type TransakAchPullProps = AchPullCallbacks & {
  sessionId: string;
  environment: AchPullEnvironment;
};

const parse = (data: string): unknown => {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export function TransakAchPull({ sessionId, environment, onReady, onSuccess, onError, onClose }: Readonly<TransakAchPullProps>) {
  const propsRef = useRef({ onReady, onSuccess, onError, onClose });
  const redirectUrlRef = useRef<string | null>(null);

  propsRef.current = { onReady, onSuccess, onError, onClose };

  const uri = useMemo(() => buildAchPullUrl({ sessionId, environment }), [sessionId, environment]);

  const machine = useMemo(
    () =>
      createAchPullStateMachine(() => ({
        onReady: () => propsRef.current.onReady?.(),
        onSuccess: (payload) => propsRef.current.onSuccess?.(payload),
        onError: (error) => propsRef.current.onError?.(error),
        onClose: () => propsRef.current.onClose?.(),
      })),
    [sessionId, environment],
  );

  useEffect(() => {
    machine.apply({ type: 'mount' });

    return () => {
      machine.apply({ type: 'unmount' });
    };
  }, [machine]);

  useEffect(() => {
    redirectUrlRef.current = null;
  }, [uri]);

  const handleMessage = (event: WebViewMessageEvent) => {
    const parsed = parse(event.nativeEvent.data);
    const redirectUrl = translateRedirectUrlEvent(parsed);

    if (redirectUrl !== null) {
      redirectUrlRef.current = redirectUrl;

      return;
    }

    const translated = translateAchPullEvent(parsed);

    if (translated === null) return;

    machine.apply(translated);
  };

  const handleOpenWindow = (event: WebViewOpenWindowEvent) => {
    const { targetUrl } = event.nativeEvent;
    const redirectUrl = redirectUrlRef.current;

    // An auth session can never complete without a redirect url.
    const opened = redirectUrl === null ? openBrowserAsync(targetUrl) : openAuthSessionAsync(targetUrl, redirectUrl, { createTask: false });

    opened.catch(() => {
      propsRef.current.onError?.({ code: 'OAUTH_LAUNCH_FAILED' });
    });
  };

  return (
    <WebView
      source={{ uri }}
      onMessage={handleMessage}
      onOpenWindow={handleOpenWindow}
      style={{ flex: 1, backgroundColor: 'transparent' }}
    />
  );
}
