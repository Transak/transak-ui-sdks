import { useEffect, useRef } from 'react';
import { createTransakApplePay } from '@transak/ui-components';
import type { ApplePayCallbacks, ApplePayEnvironment } from '@transak/ui-components-core';

export type TransakApplePayProps = ApplePayCallbacks & {
  sessionId: string;
  environment: ApplePayEnvironment;
};

export function TransakApplePay({ sessionId, environment, onReady, onClick, onSuccess, onError }: TransakApplePayProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const propsRef = useRef({ onReady, onClick, onSuccess, onError });

  propsRef.current = { onReady, onClick, onSuccess, onError };

  useEffect(() => {
    const container = containerRef.current;

    if (container === null) return undefined;

    // Block anything that isn't real Safari. `'ApplePaySession' in window` is
    // not enough: modern Chrome on macOS exposes the constructor and falls
    // back to a cross-device QR-code flow that we don't want here. The UA
    // test is the cheapest reliable filter — Safari's UA includes "Safari/"
    // but NOT Chrome/Chromium/Edg/OPR/Brave/Firefox, while every Chromium-
    // based browser still keeps "Safari/" in its UA for legacy compatibility.
    //
    // Scoped to this React SDK only: the bare web SDK and RN SDK don't ship
    // this guard so callers can opt into supporting non-Safari browsers
    // with their own fallback UI when they're not using the React wrapper.
    if (typeof window === 'undefined') {
      propsRef.current.onError?.({ code: 'UNSUPPORTED_BROWSER' });

      return undefined;
    }

    const ua = window.navigator.userAgent;
    const isSafari = ua.includes('Safari/') && !/(Chrome|Chromium|Edg|OPR|Brave|Firefox|FxiOS|CriOS|Android)\//.test(ua);

    if (!isSafari || !('ApplePaySession' in window)) {
      propsRef.current.onError?.({ code: 'UNSUPPORTED_BROWSER' });

      return undefined;
    }

    const applePay = createTransakApplePay({
      sessionId,
      environment,
      onReady: () => propsRef.current.onReady?.(),
      onClick: () => propsRef.current.onClick?.(),
      onSuccess: (payload) => propsRef.current.onSuccess?.(payload),
      onError: (error) => propsRef.current.onError?.(error),
    });

    applePay.mount(container).catch(() => {
      // mount() surfaces failures via onError; the returned promise itself never rejects.
    });

    return () => {
      applePay.unmount();
    };
  }, [sessionId, environment]);

  return (
    <div
      ref={containerRef}
      data-transak-ui-module="apple-pay-container"
    />
  );
}
