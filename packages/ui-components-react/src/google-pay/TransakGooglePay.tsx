import { useEffect, useRef } from 'react';
import { createTransakGooglePay } from '@transak/ui-components';
import type { GooglePayCallbacks, GooglePayEnvironment } from '@transak/ui-components-core';

export type TransakGooglePayProps = GooglePayCallbacks & {
  sessionId: string;
  environment: GooglePayEnvironment;
};

let instanceCounter = 0;

const nextInstanceId = () => {
  instanceCounter += 1;

  return `transak-google-pay-${instanceCounter}`;
};

export function TransakGooglePay({ sessionId, environment, onReady, onSuccess, onError }: TransakGooglePayProps) {
  const idRef = useRef<string | null>(null);

  if (idRef.current === null) {
    idRef.current = nextInstanceId();
  }

  const propsRef = useRef({ onReady, onSuccess, onError });

  propsRef.current = { onReady, onSuccess, onError };

  useEffect(() => {
    const id = idRef.current;

    if (id === null) return undefined;

    const googlePay = createTransakGooglePay({
      sessionId,
      environment,
      onReady: () => propsRef.current.onReady?.(),
      onSuccess: (payload) => propsRef.current.onSuccess?.(payload),
      onError: (error) => propsRef.current.onError?.(error),
    });

    googlePay.mount(id).catch(() => {
      // mount() surfaces failures via onError; the returned promise itself never rejects.
    });

    return () => {
      googlePay.unmount();
    };
  }, [sessionId, environment]);

  return (
    <div
      id={idRef.current}
      data-transak-ui-module="google-pay-container"
    />
  );
}
