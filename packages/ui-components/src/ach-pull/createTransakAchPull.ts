import { ACH_PULL_SDK_STATE, buildAchPullUrl, createAchPullStateMachine, expectedOriginOf, translateAchPullEvent } from '@transak/ui-components-core';
import type { AchPullCallbacks, AchPullOptions } from '@transak/ui-components-core';

export type TransakAchPull = {
  mount: (containerId: string) => Promise<void>;
  unmount: () => void;
};

const createIframe = (src: string): HTMLIFrameElement => {
  const iframe = document.createElement('iframe');

  iframe.setAttribute('src', src);
  iframe.setAttribute('allow', 'payment');
  iframe.setAttribute('title', 'Bank Linking');
  iframe.setAttribute('data-transak-ui-module', 'ach-pull');
  iframe.style.border = 'none';
  iframe.style.width = '100%';
  iframe.style.height = '100%';

  return iframe;
};

export const createTransakAchPull = (options: AchPullOptions): TransakAchPull => {
  const callbacks: AchPullCallbacks = {
    onReady: options.onReady,
    onSuccess: options.onSuccess,
    onError: options.onError,
    onClose: options.onClose,
  };

  const machine = createAchPullStateMachine(() => callbacks);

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

  const raiseError = (code: Parameters<NonNullable<AchPullCallbacks['onError']>>[0]['code']) => {
    machine.apply({ type: 'error', payload: { code } });
  };

  // eslint-disable-next-line @typescript-eslint/require-await
  const mount = async (containerId: string): Promise<void> => {
    let mfeUrl: string;
    let currentExpectedOrigin: string;

    try {
      mfeUrl = buildAchPullUrl({ sessionId: options.sessionId, environment: options.environment });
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

    if (machine.getState() !== ACH_PULL_SDK_STATE.IDLE) {
      raiseError('INVALID_STATE');

      return;
    }

    iframe = createIframe(mfeUrl);

    loadTimeoutId = setTimeout(() => {
      loadTimeoutId = null;
      raiseError('IFRAME_LOAD_FAILED');
    }, 10_000);

    listener = (event: MessageEvent) => {
      if (event.origin !== currentExpectedOrigin) return;

      if (event.source !== iframe?.contentWindow) return;

      const translated = translateAchPullEvent(event.data);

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
