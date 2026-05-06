import { useEffect, useRef } from 'react';
import { createTransakApplePay } from '@transak/ui-components';
import type { ApplePayCallbacks, ApplePaySession } from '@transak/ui-components-core';

export type TransakApplePayProps = ApplePayCallbacks & {
  session: ApplePaySession;
};

let instanceCounter = 0;

const nextInstanceId = () => {
  instanceCounter += 1;

  return `transak-apple-pay-${instanceCounter}`;
};

export function TransakApplePay({ session, onReady, onSuccess, onError }: TransakApplePayProps) {
  const idRef = useRef<string | null>(null);

  if (idRef.current === null) {
    idRef.current = nextInstanceId();
  }

  const propsRef = useRef({ onReady, onSuccess, onError });

  propsRef.current = { onReady, onSuccess, onError };

  const { url } = session;

  useEffect(() => {
    const id = idRef.current;

    if (id === null) return undefined;

    const applePay = createTransakApplePay({
      session: { url },
      onReady: () => propsRef.current.onReady?.(),
      onSuccess: (payload) => propsRef.current.onSuccess?.(payload),
      onError: (error) => propsRef.current.onError?.(error),
    });

    applePay.mount(id).catch(() => {
      // mount() surfaces failures via onError; the returned promise itself never rejects.
    });

    return () => {
      applePay.unmount();
    };
  }, [url]);

  return (
    <div
      id={idRef.current}
      data-transak-ui-module="apple-pay-container"
    />
  );
}
