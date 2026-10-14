import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';
import { buildCardUrl, CARD_EVENT, dispatchCardEvent, translateCardEvent } from '@transak/ui-components-core';
import type { CardCallbacks, CardEnvironment } from '@transak/ui-components-core';

export type TransakCardProps = CardCallbacks & {
  sessionId: string;
  environment: CardEnvironment;
};

export type TransakCardRef = {
  submit: () => void;
};

type WebViewHandle = {
  postMessage: (data: string) => void;
};

const parse = (data: string): unknown => {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export const TransakCard = forwardRef<TransakCardRef, TransakCardProps>(({ sessionId, environment, onReady, onChange, onSuccess, onError }, ref) => {
  const webViewRef = useRef<WebViewHandle>(null);
  const propsRef = useRef({ onReady, onChange, onSuccess, onError });

  propsRef.current = { onReady, onChange, onSuccess, onError };

  const uri = useMemo(() => buildCardUrl({ sessionId, environment }), [sessionId, environment]);

  useImperativeHandle(ref, () => ({
    submit: () => {
      webViewRef.current?.postMessage(JSON.stringify({ event_id: CARD_EVENT.SUBMIT }));
    },
  }));

  const handleMessage = (event: WebViewMessageEvent) => {
    const parsed = parse(event.nativeEvent.data);
    const translated = translateCardEvent(parsed);

    if (translated === null) return;

    dispatchCardEvent(translated, propsRef.current);
  };

  return (
    <WebView
      ref={webViewRef as React.RefObject<WebView>}
      source={{ uri }}
      onMessage={handleMessage}
      style={{ flex: 1, backgroundColor: 'transparent' }}
    />
  );
});

TransakCard.displayName = 'TransakCard';
