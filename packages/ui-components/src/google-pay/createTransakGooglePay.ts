import { buildGooglePayUrl, createStateMachine, expectedOriginOf, SDK_STATE, translateGooglePayEvent } from '@transak/ui-components-core';
import type { GooglePayCallbacks, GooglePayOptions } from '@transak/ui-components-core';

export type TransakGooglePay = {
  mount: (containerId: string) => Promise<void>;
  unmount: () => void;
};

const createIframe = (src: string): HTMLIFrameElement => {
  const iframe = document.createElement('iframe');

  iframe.setAttribute('src', src);
  iframe.setAttribute('allow', 'payment');
  iframe.setAttribute('title', 'Google Pay');
  iframe.setAttribute('data-transak-ui-module', 'google-pay');
  iframe.style.border = 'none';
  iframe.style.width = '100%';
  iframe.style.height = '100%';

  return iframe;
};

export const createTransakGooglePay = (options: GooglePayOptions): TransakGooglePay => {
  const callbacks: GooglePayCallbacks = {
    onReady: options.onReady,
    onSuccess: options.onSuccess,
    onError: options.onError,
  };

  const machine = createStateMachine(() => callbacks);

  let iframe: HTMLIFrameElement | null = null;
  let listener: ((event: MessageEvent) => void) | null = null;
  let loadTimeoutId: ReturnType<typeof setTimeout> | null = null;

  const teardown = () => {
    if (listener) {
      window.removeEventListener('message', listener);
      listener = null;
    }

    if (loadTimeoutId !== null) {
      clearTimeout(loadTimeoutId);
      loadTimeoutId = null;
    }

    if (iframe?.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }

    iframe = null;
  };

  const raiseError = (code: Parameters<NonNullable<GooglePayCallbacks['onError']>>[0]['code']) => {
    machine.apply({ type: 'error', payload: { code } });
  };

  // eslint-disable-next-line @typescript-eslint/require-await
  const mount = async (containerId: string): Promise<void> => {
    let mfeUrl: string;
    let expectedOrigin: string;

    try {
      mfeUrl = buildGooglePayUrl({ sessionId: options.sessionId, environment: options.environment });
      expectedOrigin = expectedOriginOf(mfeUrl);
    } catch {
      raiseError('INVALID_OPTIONS');

      return;
    }

    const container = document.getElementById(containerId);

    if (!container) {
      raiseError('INVALID_OPTIONS');

      return;
    }

    if (machine.getState() !== SDK_STATE.IDLE) {
      raiseError('INVALID_STATE');

      return;
    }

    iframe = createIframe(mfeUrl);

    loadTimeoutId = setTimeout(() => {
      loadTimeoutId = null;
      raiseError('IFRAME_LOAD_FAILED');
    }, 10_000);

    listener = (event: MessageEvent) => {
      if (event.origin !== expectedOrigin) return;

      if (event.source !== iframe?.contentWindow) return;

      const translated = translateGooglePayEvent(event.data);

      if (translated === null) return;

      if (translated.type === 'ready' && loadTimeoutId !== null) {
        clearTimeout(loadTimeoutId);
        loadTimeoutId = null;
      }

      machine.apply(translated);
    };

    window.addEventListener('message', listener);
    container.appendChild(iframe);
    machine.apply({ type: 'mount' });
  };

  const unmount = () => {
    teardown();
    machine.apply({ type: 'unmount' });
  };

  return {
    mount,
    unmount,
  };
};
