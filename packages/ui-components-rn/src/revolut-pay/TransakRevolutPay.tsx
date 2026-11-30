import { useMemo, useRef } from 'react';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';
import { buildRevolutPayUrl, dispatchRevolutPayEvent, translateRevolutPayEvent } from '@transak/ui-components-core';
import type { RevolutPayCallbacks, RevolutPayEnvironment } from '@transak/ui-components-core';

export type TransakRevolutPayProps = RevolutPayCallbacks & {
  sessionId: string;
  environment: RevolutPayEnvironment;
  paymentToken?: string;
};

const parse = (data: string): unknown => {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export function TransakRevolutPay({ sessionId, environment, paymentToken, onReady, onClick, onSuccess, onError }: TransakRevolutPayProps) {
  const propsRef = useRef({ onReady, onClick, onSuccess, onError });

  propsRef.current = { onReady, onClick, onSuccess, onError };

  const uri = useMemo(() => buildRevolutPayUrl({ sessionId, environment, paymentToken }), [sessionId, environment, paymentToken]);

  const handleMessage = (event: WebViewMessageEvent) => {
    const parsed = parse(event.nativeEvent.data);
    const translated = translateRevolutPayEvent(parsed);

    if (translated === null) return;

    dispatchRevolutPayEvent(translated, propsRef.current);
  };

  return (
    <WebView
      source={{ uri }}
      onMessage={handleMessage}
      style={{ flex: 1, backgroundColor: 'transparent' }}
    />
  );
}
