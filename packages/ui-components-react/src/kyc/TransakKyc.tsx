import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { createTransakKyc } from '@transak/ui-components';
import type { TransakKyc as TransakKycInstance } from '@transak/ui-components';
import type { KycCallbacks, KycEnvironment } from '@transak/ui-components-core';

export type TransakKycProps = KycCallbacks & {
  sessionId: string;
  environment: KycEnvironment;
};

export type TransakKycRef = {
  next: () => void;
  back: () => void;
};

let instanceCounter = 0;

const nextInstanceId = () => {
  instanceCounter += 1;

  return `transak-kyc-${instanceCounter}`;
};

export const TransakKyc = forwardRef<TransakKycRef, TransakKycProps>(function TransakKyc(
  { sessionId, environment, onReady, onStateChange, onSuccess, onError },
  ref,
) {
  const idRef = useRef<string | null>(null);

  if (idRef.current === null) {
    idRef.current = nextInstanceId();
  }

  const propsRef = useRef({ onReady, onStateChange, onSuccess, onError });

  propsRef.current = { onReady, onStateChange, onSuccess, onError };

  const instanceRef = useRef<TransakKycInstance | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      next: () => {
        instanceRef.current?.next();
      },
      back: () => {
        instanceRef.current?.back();
      },
    }),
    [],
  );

  useEffect(() => {
    const id = idRef.current;

    if (id === null) return undefined;

    const kyc = createTransakKyc({
      sessionId,
      environment,
      onReady: () => propsRef.current.onReady?.(),
      onStateChange: (state) => propsRef.current.onStateChange?.(state),
      onSuccess: (payload) => propsRef.current.onSuccess?.(payload),
      onError: (error) => propsRef.current.onError?.(error),
    });

    instanceRef.current = kyc;

    kyc.mount(id).catch(() => {
      // mount() surfaces failures via onError; the returned promise itself never rejects.
    });

    return () => {
      instanceRef.current = null;
      kyc.unmount();
    };
  }, [sessionId, environment]);

  return (
    <div
      id={idRef.current}
      data-transak-ui-module="kyc-container"
      style={{ width: '100%', height: '100%' }}
    />
  );
});
