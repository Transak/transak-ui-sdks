import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';
import { buildCardUrl, CARD_EVENT, CARD_SDK_STATE, createCardStateMachine, translateCardEvent } from '@transak/ui-components-core';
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

  const machine = useMemo(
    () =>
      createCardStateMachine(() => ({
        onReady: () => propsRef.current.onReady?.(),
        onChange: (payload) => propsRef.current.onChange?.(payload),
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

  useImperativeHandle(ref, () => ({
    submit: () => {
      if (machine.getState() !== CARD_SDK_STATE.READY) {
        machine.apply({ type: 'error', payload: { code: 'INVALID_STATE' } });

        return;
      }

      webViewRef.current?.postMessage(JSON.stringify({ event_id: CARD_EVENT.SUBMIT }));
    },
  }));

  const handleMessage = (event: WebViewMessageEvent) => {
    const parsed = parse(event.nativeEvent.data);
    const translated = translateCardEvent(parsed);

    if (translated === null) return;

    machine.apply(translated);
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
