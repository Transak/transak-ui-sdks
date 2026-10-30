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

export const TransakKyc = forwardRef<TransakKycRef, TransakKycProps>(
  ({ sessionId, environment, onReady, onStateChange, onSubmitted, onError, onDismiss }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);

    const propsRef = useRef({ onReady, onStateChange, onSubmitted, onError, onDismiss });

    propsRef.current = { onReady, onStateChange, onSubmitted, onError, onDismiss };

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
      const container = containerRef.current;

      if (container === null) return undefined;

      const kyc = createTransakKyc({
        sessionId,
        environment,
        onReady: () => propsRef.current.onReady?.(),
        onStateChange: (state) => propsRef.current.onStateChange?.(state),
        onSubmitted: (payload) => propsRef.current.onSubmitted?.(payload),
        onError: (error) => propsRef.current.onError?.(error),
        onDismiss: () => propsRef.current.onDismiss?.(),
      });

      instanceRef.current = kyc;

      kyc.mount(container).catch(() => {
        // mount() surfaces failures via onError; the returned promise itself never rejects.
      });

      return () => {
        instanceRef.current = null;
        kyc.unmount();
      };
    }, [sessionId, environment]);

    return (
      <div
        ref={containerRef}
        data-transak-ui-module="kyc-container"
        style={{ width: '100%', height: '100%' }}
      />
    );
  },
);

TransakKyc.displayName = 'TransakKyc';
