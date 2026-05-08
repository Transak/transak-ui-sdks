import { useEffect, useRef } from 'react';
import { createTransakApplePay } from '@transak/ui-components';
import type { ApplePayCallbacks, ApplePayEnvironment } from '@transak/ui-components-core';

export type TransakApplePayProps = ApplePayCallbacks & {
  sessionId: string;
  environment: ApplePayEnvironment;
};

let instanceCounter = 0;

const nextInstanceId = () => {
  instanceCounter += 1;

  return `transak-apple-pay-${instanceCounter}`;
};

export function TransakApplePay({ sessionId, environment, onReady, onSuccess, onError }: TransakApplePayProps) {
  const idRef = useRef<string | null>(null);

  if (idRef.current === null) {
    idRef.current = nextInstanceId();
  }

  const propsRef = useRef({ onReady, onSuccess, onError });

  propsRef.current = { onReady, onSuccess, onError };

  useEffect(() => {
    const id = idRef.current;

    if (id === null) return undefined;

    const applePay = createTransakApplePay({
      sessionId,
      environment,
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
  }, [sessionId, environment]);

  return (
    <div
      id={idRef.current}
      data-transak-ui-module="apple-pay-container"
    />
  );
}
