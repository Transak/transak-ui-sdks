import { useMemo, useRef } from 'react';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';
import { buildApplePayUrl, dispatchApplePayEvent, translateApplePayEvent } from '@transak/ui-components-core';
import type { ApplePayCallbacks, ApplePayEnvironment } from '@transak/ui-components-core';

export type TransakApplePayProps = ApplePayCallbacks & {
  sessionId: string;
  environment: ApplePayEnvironment;
};

const parse = (data: string): unknown => {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export function TransakApplePay({ sessionId, environment, onReady, onClick, onSuccess, onError }: TransakApplePayProps) {
  const propsRef = useRef({ onReady, onClick, onSuccess, onError });

  propsRef.current = { onReady, onClick, onSuccess, onError };

  const uri = useMemo(() => buildApplePayUrl({ sessionId, environment }), [sessionId, environment]);

  const handleMessage = (event: WebViewMessageEvent) => {
    const parsed = parse(event.nativeEvent.data);
    const translated = translateApplePayEvent(parsed);

    if (translated === null) return;

    dispatchApplePayEvent(translated, propsRef.current);
  };

  return (
    <WebView
      source={{ uri }}
      onMessage={handleMessage}
      enableApplePay
      style={{ flex: 1, backgroundColor: 'transparent' }}
    />
  );
}
