import { useEffect, useMemo, useRef } from 'react';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';
import { buildGooglePayUrl, createStateMachine, translateGooglePayEvent } from '@transak/ui-components-core';
import type { GooglePayCallbacks, GooglePayEnvironment } from '@transak/ui-components-core';

export type TransakGooglePayProps = GooglePayCallbacks & {
  sessionId: string;
  environment: GooglePayEnvironment;
};

const parse = (data: string): unknown => {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export function TransakGooglePay({ sessionId, environment, onReady, onSuccess, onError }: TransakGooglePayProps) {
  const propsRef = useRef({ onReady, onSuccess, onError });

  propsRef.current = { onReady, onSuccess, onError };

  const uri = useMemo(() => buildGooglePayUrl({ sessionId, environment }), [sessionId, environment]);

  const machine = useMemo(
    () =>
      createStateMachine(() => ({
        onReady: () => propsRef.current.onReady?.(),
        onSuccess: (payload) => propsRef.current.onSuccess?.(payload),
        onError: (error) => propsRef.current.onError?.(error),
      })),
    [sessionId, environment],
  );

  useEffect(() => {
    machine.apply({ type: 'mount' });

    return () => {
      machine.apply({ type: 'unmount' });
    };
  }, [machine]);

  const handleMessage = (event: WebViewMessageEvent) => {
    const parsed = parse(event.nativeEvent.data);
    const translated = translateGooglePayEvent(parsed);

    if (translated === null) return;

    machine.apply(translated);
  };

  return (
    <WebView
      source={{ uri }}
      onMessage={handleMessage}
      style={{ flex: 1, backgroundColor: 'transparent' }}
    />
  );
}
