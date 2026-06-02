import { buildCardUrl, CARD_EVENT, CARD_SDK_STATE, createCardStateMachine, expectedOriginOf, translateCardEvent } from '@transak/ui-components-core';
import type { CardCallbacks, CardOptions } from '@transak/ui-components-core';

export type TransakCard = {
  mount: (containerId: string) => Promise<void>;
  submit: () => void;
  unmount: () => void;
};

const createIframe = (src: string): HTMLIFrameElement => {
  const iframe = document.createElement('iframe');

  iframe.setAttribute('src', src);
  iframe.setAttribute('allow', 'payment');
  iframe.setAttribute('title', 'Card');
  iframe.setAttribute('data-transak-ui-module', 'card');
  iframe.style.border = 'none';
  iframe.style.width = '100%';
  iframe.style.height = '100%';

  return iframe;
};

export const createTransakCard = (options: CardOptions): TransakCard => {
  const callbacks: CardCallbacks = {
    onReady: options.onReady,
    onChange: options.onChange,
    onSuccess: options.onSuccess,
    onError: options.onError,
  };

  const machine = createCardStateMachine(() => callbacks);

  let iframe: HTMLIFrameElement | null = null;
  let listener: ((event: MessageEvent) => void) | null = null;
  let loadTimeoutId: ReturnType<typeof setTimeout> | null = null;
  let expectedOrigin: string | null = null;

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
  };

  const raiseError = (code: Parameters<NonNullable<CardCallbacks['onError']>>[0]['code']) => {
    machine.apply({ type: 'error', payload: { code } });
  };

  // eslint-disable-next-line @typescript-eslint/require-await
  const mount = async (containerId: string): Promise<void> => {
    let mfeUrl: string;
    let currentExpectedOrigin: string;

    try {
      mfeUrl = buildCardUrl({ sessionId: options.sessionId, environment: options.environment });
      currentExpectedOrigin = expectedOriginOf(mfeUrl);
    } catch {
      raiseError('INVALID_OPTIONS');

      return;
    }

    const container = document.getElementById(containerId);

    if (!container) {
      raiseError('INVALID_OPTIONS');

      return;
    }

    if (machine.getState() !== CARD_SDK_STATE.IDLE) {
      raiseError('INVALID_STATE');

      return;
    }

    iframe = createIframe(mfeUrl);
    expectedOrigin = currentExpectedOrigin;

    loadTimeoutId = setTimeout(() => {
      loadTimeoutId = null;
      raiseError('IFRAME_LOAD_FAILED');
    }, 10_000);

    listener = (event: MessageEvent) => {
      if (event.origin !== currentExpectedOrigin) return;

      if (event.source !== iframe?.contentWindow) return;

      const translated = translateCardEvent(event.data);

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

  const submit = () => {
    if (machine.getState() !== CARD_SDK_STATE.READY || !expectedOrigin) {
      raiseError('INVALID_STATE');

      return;
    }

    iframe?.contentWindow?.postMessage({ event_id: CARD_EVENT.SUBMIT }, expectedOrigin);
  };

  const unmount = () => {
    teardown();
    machine.apply({ type: 'unmount' });
  };

  return {
    mount,
    submit,
    unmount,
  };
};
