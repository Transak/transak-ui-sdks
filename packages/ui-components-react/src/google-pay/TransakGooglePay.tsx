import { useEffect, useRef } from 'react';
import { createTransakGooglePay } from '@transak/ui-components';
import type { GooglePayCallbacks, GooglePayEnvironment } from '@transak/ui-components-core';

export type TransakGooglePayProps = GooglePayCallbacks & {
  sessionId: string;
  environment: GooglePayEnvironment;
};

export function TransakGooglePay({ sessionId, environment, onReady, onClick, onSuccess, onError }: TransakGooglePayProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const propsRef = useRef({ onReady, onClick, onSuccess, onError });

  propsRef.current = { onReady, onClick, onSuccess, onError };

  useEffect(() => {
    const container = containerRef.current;

    if (container === null) return undefined;

    const googlePay = createTransakGooglePay({
      sessionId,
      environment,
      onReady: () => propsRef.current.onReady?.(),
      onClick: () => propsRef.current.onClick?.(),
      onSuccess: (payload) => propsRef.current.onSuccess?.(payload),
      onError: (error) => propsRef.current.onError?.(error),
    });

    googlePay.mount(container).catch(() => {
      // mount() surfaces failures via onError; the returned promise itself never rejects.
    });

    return () => {
      googlePay.unmount();
    };
  }, [sessionId, environment]);

  return (
    <div
      ref={containerRef}
      data-transak-ui-module="google-pay-container"
    />
  );
}
