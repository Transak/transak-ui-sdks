import {
  buildGooglePayUrl,
  dispatchGooglePayEvent,
  errorMessageOf,
  expectedOriginOf,
  IFRAME_LOAD_TIMEOUT_MS,
  SDK_ERROR_MESSAGE,
  toSdkError,
  translateGooglePayEvent,
} from '@transak/ui-components-core';
import type { GooglePayCallbacks, GooglePayOptions, SdkErrorCode } from '@transak/ui-components-core';
import { resolveContainer } from '#utils/resolve-container';

export type TransakGooglePay = {
  mount: (container: string | HTMLElement) => Promise<void>;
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
    onClick: options.onClick,
    onSuccess: options.onSuccess,
    onError: options.onError,
  };

  let iframe: HTMLIFrameElement | null = null;
  let listener: ((event: MessageEvent) => void) | null = null;
  let loadTimeoutId: ReturnType<typeof setTimeout> | null = null;
  let isMounted = false;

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
    isMounted = false;
  };

  const raiseError = (code: SdkErrorCode, message?: string) => {
    callbacks.onError?.(toSdkError(code, message));
  };

  // eslint-disable-next-line @typescript-eslint/require-await
  const mount = async (container: string | HTMLElement): Promise<void> => {
    let mfeUrl: string;
    let expectedOrigin: string;

    try {
      mfeUrl = buildGooglePayUrl({ sessionId: options.sessionId, environment: options.environment });
      expectedOrigin = expectedOriginOf(mfeUrl);
    } catch (error) {
      raiseError('INVALID_OPTIONS', errorMessageOf(error));

      return;
    }

    const containerElement = resolveContainer(container);

    if (!containerElement) {
      raiseError('INVALID_OPTIONS', SDK_ERROR_MESSAGE.CONTAINER_NOT_FOUND);

      return;
    }

    if (isMounted) {
      raiseError('INVALID_STATE', SDK_ERROR_MESSAGE.ALREADY_MOUNTED);

      return;
    }

    isMounted = true;
    iframe = createIframe(mfeUrl);

    loadTimeoutId = setTimeout(() => {
      loadTimeoutId = null;
      raiseError('IFRAME_LOAD_FAILED');
    }, IFRAME_LOAD_TIMEOUT_MS);

    listener = (event: MessageEvent) => {
      if (event.origin !== expectedOrigin) return;

      if (event.source !== iframe?.contentWindow) return;

      const translated = translateGooglePayEvent(event.data);

      if (translated === null) return;

      if (translated.type === 'ready' && loadTimeoutId !== null) {
        clearTimeout(loadTimeoutId);
        loadTimeoutId = null;
      }

      dispatchGooglePayEvent(translated, callbacks);
    };

    window.addEventListener('message', listener);
    containerElement.appendChild(iframe);
  };

  const unmount = () => {
    teardown();
  };

  return {
    mount,
    unmount,
  };
};
