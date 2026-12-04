import {
  buildKycUrl,
  dispatchKycEvent,
  errorMessageOf,
  expectedOriginOf,
  IFRAME_LOAD_TIMEOUT_MS,
  KYC_EVENT,
  SDK_ERROR_MESSAGE,
  toSdkError,
  translateKycEvent,
} from '@transak/ui-components-core';
import type { KycCallbacks, KycOptions, SdkErrorCode } from '@transak/ui-components-core';
import { resolveContainer } from '#utils/resolve-container';

export type TransakKyc = {
  mount: (container: string | HTMLElement) => Promise<void>;
  next: () => void;
  back: () => void;
  unmount: () => void;
};

const createIframe = (src: string): HTMLIFrameElement => {
  const iframe = document.createElement('iframe');

  iframe.setAttribute('src', src);
  iframe.setAttribute('allow', 'camera; microphone; accelerometer; gyroscope; magnetometer');
  iframe.setAttribute('title', 'KYC');
  iframe.setAttribute('data-transak-ui-module', 'kyc');
  iframe.style.border = 'none';
  iframe.style.width = '100%';
  iframe.style.height = '100%';

  return iframe;
};

export const createTransakKyc = (options: KycOptions): TransakKyc => {
  const callbacks: KycCallbacks = {
    onReady: options.onReady,
    onStateChange: options.onStateChange,
    onSubmitted: options.onSubmitted,
    onError: options.onError,
    onDismiss: options.onDismiss,
  };

  let iframe: HTMLIFrameElement | null = null;
  let listener: ((event: MessageEvent) => void) | null = null;
  let loadTimeoutId: ReturnType<typeof setTimeout> | null = null;
  let expectedOrigin: string | null = null;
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
    expectedOrigin = null;
    isMounted = false;
  };

  const raiseError = (code: SdkErrorCode, message?: string) => {
    callbacks.onError?.(toSdkError(code, message));
  };

  // eslint-disable-next-line @typescript-eslint/require-await
  const mount = async (container: string | HTMLElement): Promise<void> => {
    let mfeUrl: string;
    let currentExpectedOrigin: string;

    try {
      mfeUrl = buildKycUrl({ sessionId: options.sessionId, environment: options.environment });
      currentExpectedOrigin = expectedOriginOf(mfeUrl);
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
    expectedOrigin = currentExpectedOrigin;

    loadTimeoutId = setTimeout(() => {
      loadTimeoutId = null;
      raiseError('IFRAME_LOAD_FAILED');
    }, IFRAME_LOAD_TIMEOUT_MS);

    listener = (event: MessageEvent) => {
      if (event.origin !== currentExpectedOrigin) return;

      if (event.source !== iframe?.contentWindow) return;

      const translated = translateKycEvent(event.data);

      if (translated === null) return;

      if (translated.type === 'ready' && loadTimeoutId !== null) {
        clearTimeout(loadTimeoutId);
        loadTimeoutId = null;
      }

      dispatchKycEvent(translated, callbacks);
    };

    window.addEventListener('message', listener);
    containerElement.appendChild(iframe);
  };

  const sendCommand = (eventId: typeof KYC_EVENT.NEXT | typeof KYC_EVENT.BACK) => {
    if (!expectedOrigin) return;

    iframe?.contentWindow?.postMessage({ event_id: eventId }, expectedOrigin);
  };

  const next = () => sendCommand(KYC_EVENT.NEXT);
  const back = () => sendCommand(KYC_EVENT.BACK);

  const unmount = () => {
    teardown();
  };

  return {
    mount,
    next,
    back,
    unmount,
  };
};
