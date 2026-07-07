import { useEffect, useRef } from 'react';
import { createTransakAchPull } from '@transak/ui-components';
import type { TransakAchPull as TransakAchPullInstance } from '@transak/ui-components';
import type { AchPullCallbacks, AchPullEnvironment } from '@transak/ui-components-core';

export type TransakAchPullProps = AchPullCallbacks & {
  sessionId: string;
  environment: AchPullEnvironment;
};

let instanceCounter = 0;

const nextInstanceId = () => {
  instanceCounter += 1;

  return `transak-ach-pull-${instanceCounter}`;
};

export function TransakAchPull({ sessionId, environment, onReady, onSuccess, onError, onClose }: Readonly<TransakAchPullProps>) {
  const idRef = useRef<string | null>(null);

  if (idRef.current === null) {
    idRef.current = nextInstanceId();
  }

  const propsRef = useRef({ onReady, onSuccess, onError, onClose });

  propsRef.current = { onReady, onSuccess, onError, onClose };

  const instanceRef = useRef<TransakAchPullInstance | null>(null);

  useEffect(() => {
    const id = idRef.current;

    if (id === null) return undefined;

    const achPull = createTransakAchPull({
      sessionId,
      environment,
      onReady: () => propsRef.current.onReady?.(),
      onSuccess: (payload) => propsRef.current.onSuccess?.(payload),
      onError: (error) => propsRef.current.onError?.(error),
      onClose: () => propsRef.current.onClose?.(),
    });

    instanceRef.current = achPull;

    achPull.mount(id).catch(() => {
      // mount() surfaces failures via onError; the returned promise itself never rejects.
    });

    return () => {
      instanceRef.current = null;
      achPull.unmount();
    };
  }, [sessionId, environment]);

  return (
    <div
      id={idRef.current}
      data-transak-ui-module="ach-pull-container"
      style={{ width: '100%', height: '100%' }}
    />
  );
}
