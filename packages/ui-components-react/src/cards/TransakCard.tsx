import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { createTransakCard } from '@transak/ui-components';
import type { TransakCard as TransakCardInstance } from '@transak/ui-components';
import type { CardCallbacks, CardEnvironment } from '@transak/ui-components-core';

export type TransakCardProps = CardCallbacks & {
  sessionId: string;
  environment: CardEnvironment;
};

export type TransakCardRef = {
  submit: () => void;
};

let instanceCounter = 0;

const nextInstanceId = () => {
  instanceCounter += 1;

  return `transak-card-${instanceCounter}`;
};

export const TransakCard = forwardRef<TransakCardRef, TransakCardProps>(({ sessionId, environment, onReady, onChange, onSuccess, onError }, ref) => {
  const idRef = useRef<string | null>(null);

  if (idRef.current === null) {
    idRef.current = nextInstanceId();
  }

  const propsRef = useRef({ onReady, onChange, onSuccess, onError });

  propsRef.current = { onReady, onChange, onSuccess, onError };

  const instanceRef = useRef<TransakCardInstance | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      submit: () => {
        instanceRef.current?.submit();
      },
    }),
    [],
  );

  useEffect(() => {
    const id = idRef.current;

    if (id === null) return undefined;

    const card = createTransakCard({
      sessionId,
      environment,
      onReady: () => propsRef.current.onReady?.(),
      onChange: (payload) => propsRef.current.onChange?.(payload),
      onSuccess: (payload) => propsRef.current.onSuccess?.(payload),
      onError: (error) => propsRef.current.onError?.(error),
    });

    instanceRef.current = card;

    card.mount(id).catch(() => {
      // mount() surfaces failures via onError; the returned promise itself never rejects.
    });

    return () => {
      instanceRef.current = null;
      card.unmount();
    };
  }, [sessionId, environment]);

  return (
    <div
      id={idRef.current}
      data-transak-ui-module="card-container"
      style={{ width: '100%', height: '100%' }}
    />
  );
});

TransakCard.displayName = 'TransakCard';
