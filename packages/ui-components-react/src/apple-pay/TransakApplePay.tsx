import { useEffect, useRef } from "react";
import { createTransakApplePay } from "@transak/ui-components";
import type {
  ApplePayCallbacks,
  ApplePaySession,
} from "@transak/ui-components-core";

export type TransakApplePayProps = ApplePayCallbacks & {
  session: ApplePaySession;
};

let instanceCounter = 0;

const nextInstanceId = () => {
  instanceCounter += 1;

  return `transak-apple-pay-${instanceCounter}`;
};

export function TransakApplePay({
  session,
  onReady,
  onPaymentCaptured,
  onClose,
  onError,
}: TransakApplePayProps) {
  const idRef = useRef<string | null>(null);

  if (idRef.current === null) {
    idRef.current = nextInstanceId();
  }

  const propsRef = useRef({ onReady, onPaymentCaptured, onClose, onError });

  propsRef.current = { onReady, onPaymentCaptured, onClose, onError };

  const { uiModuleUrl } = session;

  useEffect(() => {
    const id = idRef.current;

    if (id === null) return undefined;

    const applePay = createTransakApplePay({
      session: { uiModuleUrl },
      onReady: () => propsRef.current.onReady?.(),
      onPaymentCaptured: (payload) =>
        propsRef.current.onPaymentCaptured?.(payload),
      onClose: () => propsRef.current.onClose?.(),
      onError: (error) => propsRef.current.onError?.(error),
    });

    applePay.mount(id).catch(() => {
      // mount() surfaces failures via onError; the returned promise itself never rejects.
    });

    return () => {
      applePay.unmount();
    };
  }, [uiModuleUrl]);

  return (
    <div id={idRef.current} data-transak-ui-module="apple-pay-container" />
  );
}
