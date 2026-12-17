import { useMemo, useRef } from 'react';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';
import { buildGooglePayUrl, dispatchGooglePayEvent, translateGooglePayEvent } from '@transak/ui-components-core';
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

export function TransakGooglePay({ sessionId, environment, onReady, onClick, onSuccess, onError }: TransakGooglePayProps) {
  const propsRef = useRef({ onReady, onClick, onSuccess, onError });

  propsRef.current = { onReady, onClick, onSuccess, onError };

  const uri = useMemo(() => buildGooglePayUrl({ sessionId, environment }), [sessionId, environment]);

  const handleMessage = (event: WebViewMessageEvent) => {
    const parsed = parse(event.nativeEvent.data);
    const translated = translateGooglePayEvent(parsed);

    if (translated === null) return;

    dispatchGooglePayEvent(translated, propsRef.current);
  };

  return (
    <WebView
      source={{ uri }}
      onMessage={handleMessage}
      paymentRequestEnabled
      style={{ flex: 1, backgroundColor: 'transparent' }}
    />
  );
}
