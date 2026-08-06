import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';
import { buildKycUrl, createKycStateMachine, KYC_EVENT, KYC_SDK_STATE, translateKycEvent } from '@transak/ui-components-core';
import type { KycCallbacks, KycEnvironment } from '@transak/ui-components-core';

export type TransakKycProps = KycCallbacks & {
  sessionId: string;
  environment: KycEnvironment;
};

export type TransakKycRef = {
  next: () => void;
  back: () => void;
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

export const TransakKyc = forwardRef<TransakKycRef, TransakKycProps>(
  ({ sessionId, environment, onReady, onStateChange, onSubmitted, onError }, ref) => {
    const webViewRef = useRef<WebViewHandle>(null);
    const propsRef = useRef({ onReady, onStateChange, onSubmitted, onError });

    propsRef.current = { onReady, onStateChange, onSubmitted, onError };

    const uri = useMemo(() => buildKycUrl({ sessionId, environment }), [sessionId, environment]);

    const machine = useMemo(
      () =>
        createKycStateMachine(() => ({
          onReady: () => propsRef.current.onReady?.(),
          onStateChange: (state) => propsRef.current.onStateChange?.(state),
          onSubmitted: (payload) => propsRef.current.onSubmitted?.(payload),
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

    const sendCommand = (eventId: typeof KYC_EVENT.NEXT | typeof KYC_EVENT.BACK) => {
      if (machine.getState() !== KYC_SDK_STATE.READY) {
        machine.apply({ type: 'error', payload: { code: 'INVALID_STATE' } });

        return;
      }

      webViewRef.current?.postMessage(JSON.stringify({ event_id: eventId }));
    };

    useImperativeHandle(ref, () => ({
      next: () => sendCommand(KYC_EVENT.NEXT),
      back: () => sendCommand(KYC_EVENT.BACK),
    }));

    const handleMessage = (event: WebViewMessageEvent) => {
      const parsed = parse(event.nativeEvent.data);
      const translated = translateKycEvent(parsed);

      if (translated === null) return;

      machine.apply(translated);
    };

    return (
      <WebView
        ref={webViewRef as React.RefObject<WebView>}
        source={{ uri }}
        onMessage={handleMessage}
        allowsInlineMediaPlayback
        mediaCapturePermissionGrantType="grant"
        style={{ flex: 1, backgroundColor: 'transparent' }}
      />
    );
  },
);

TransakKyc.displayName = 'TransakKyc';
