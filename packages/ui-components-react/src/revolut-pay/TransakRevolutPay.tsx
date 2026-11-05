import { useEffect, useRef } from 'react';
import { createTransakRevolutPay } from '@transak/ui-components';
import type { RevolutPayCallbacks, RevolutPayEnvironment } from '@transak/ui-components-core';

export type TransakRevolutPayProps = RevolutPayCallbacks & {
  sessionId: string;
  environment: RevolutPayEnvironment;
  paymentToken?: string;
};

export function TransakRevolutPay({ sessionId, environment, paymentToken, onReady, onSuccess, onError }: TransakRevolutPayProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const propsRef = useRef({ onReady, onSuccess, onError });

  propsRef.current = { onReady, onSuccess, onError };

  useEffect(() => {
    const container = containerRef.current;

    if (container === null) return undefined;

    const revolutPay = createTransakRevolutPay({
      sessionId,
      environment,
      paymentToken,
      onReady: () => propsRef.current.onReady?.(),
      onSuccess: (payload) => propsRef.current.onSuccess?.(payload),
      onError: (error) => propsRef.current.onError?.(error),
    });

    revolutPay.mount(container).catch(() => undefined);

    return () => {
      revolutPay.unmount();
    };
  }, [sessionId, environment, paymentToken]);

  return (
    <div
      ref={containerRef}
      data-transak-ui-module="revolut-pay-container"
    />
  );
}
