import { useEffect, useMemo, useRef } from 'react';
import { Linking } from 'react-native';
import { openBrowserAsync, dismissBrowser } from 'expo-web-browser';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import { buildAchPullUrl, createAchPullStateMachine, translateAchPullEvent } from '@transak/ui-components-core';
import type { AchPullCallbacks, AchPullEnvironment } from '@transak/ui-components-core';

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

const openExternalUrl = async (url: string): Promise<void> => {
  try {
    await openBrowserAsync(url);
  } catch {
    await Linking.openURL(url);
  }
};

export function TransakAchPull({ sessionId, environment, onReady, onSuccess, onError, onClose }: Readonly<TransakAchPullProps>) {
  const propsRef = useRef({ onReady, onSuccess, onError, onClose });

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
    const subscription = Linking.addEventListener('url', () => {
      dismissBrowser();
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const handleMessage = (event: WebViewMessageEvent) => {
    const parsed = parse(event.nativeEvent.data);
    const translated = translateAchPullEvent(parsed);

    if (translated === null) return;

    machine.apply(translated);
  };

  const handleOpenWindow = (event: WebViewOpenWindowEvent) => {
    const { targetUrl } = event.nativeEvent;

    openExternalUrl(targetUrl).catch(() => {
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
