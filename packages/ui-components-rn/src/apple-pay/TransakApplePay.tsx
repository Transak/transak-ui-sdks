import { useEffect, useMemo, useRef } from "react";
import { WebView } from "react-native-webview";
import type { WebViewMessageEvent } from "react-native-webview";
import {
  createStateMachine,
  translateApplePayEvent,
} from "@transak/ui-components-core";
import type {
  ApplePayCallbacks,
  ApplePaySession,
} from "@transak/ui-components-core";

export type TransakApplePayProps = ApplePayCallbacks & {
  session: ApplePaySession;
};

const parse = (data: string): unknown => {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export function TransakApplePay({
  session,
  onReady,
  onPaymentCaptured,
  onClose,
  onError,
}: TransakApplePayProps) {
  const propsRef = useRef({ onReady, onPaymentCaptured, onClose, onError });

  propsRef.current = { onReady, onPaymentCaptured, onClose, onError };

  const machine = useMemo(
    () =>
      createStateMachine(() => ({
        onReady: () => propsRef.current.onReady?.(),
        onPaymentCaptured: (payload) =>
          propsRef.current.onPaymentCaptured?.(payload),
        onClose: () => propsRef.current.onClose?.(),
        onError: (error) => propsRef.current.onError?.(error),
      })),
    [session.uiModuleUrl],
  );

  useEffect(() => {
    machine.apply({ type: "mount" });

    return () => {
      machine.apply({ type: "unmount" });
    };
  }, [machine]);

  const handleMessage = (event: WebViewMessageEvent) => {
    const parsed = parse(event.nativeEvent.data);
    const translated = translateApplePayEvent(parsed);

    if (translated === null) return;

    machine.apply(translated);
  };

  return (
    <WebView source={{ uri: session.uiModuleUrl }} onMessage={handleMessage} />
  );
}
