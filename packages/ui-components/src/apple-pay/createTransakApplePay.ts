import {
  createStateMachine,
  expectedOriginOf,
  SDK_STATE,
  translateApplePayEvent,
} from "@transak/ui-components-core";
import type {
  ApplePayCallbacks,
  ApplePayOptions,
} from "@transak/ui-components-core";

export type TransakApplePay = {
  mount: (containerId: string) => Promise<void>;
  unmount: () => void;
};

const createIframe = (src: string): HTMLIFrameElement => {
  const iframe = document.createElement("iframe");

  iframe.setAttribute("src", src);
  iframe.setAttribute("allow", "payment");
  iframe.setAttribute("data-transak-ui-module", "apple-pay");
  iframe.style.border = "none";
  iframe.style.width = "100%";
  iframe.style.height = "100%";

  return iframe;
};

export const createTransakApplePay = (
  options: ApplePayOptions,
): TransakApplePay => {
  let callbacks: ApplePayCallbacks = {
    onReady: options.onReady,
    onPaymentCaptured: options.onPaymentCaptured,
    onClose: options.onClose,
    onError: options.onError,
  };

  const machine = createStateMachine(() => callbacks);

  let iframe: HTMLIFrameElement | null = null;
  let listener: ((event: MessageEvent) => void) | null = null;
  let loadTimeoutId: ReturnType<typeof setTimeout> | null = null;

  const teardown = () => {
    if (listener) {
      window.removeEventListener("message", listener);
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

  const raiseError = (
    code: Parameters<NonNullable<ApplePayCallbacks["onError"]>>[0]["code"],
    message: string,
  ) => {
    machine.apply({ type: "error", payload: { code, message } });
  };

  // eslint-disable-next-line @typescript-eslint/require-await
  const mount = async (containerId: string): Promise<void> => {
    if (
      !options.session ||
      typeof options.session.uiModuleUrl !== "string" ||
      options.session.uiModuleUrl.length === 0
    ) {
      raiseError("INVALID_OPTIONS", "session.uiModuleUrl is required.");

      return;
    }

    let expectedOrigin: string;

    try {
      expectedOrigin = expectedOriginOf(options.session.uiModuleUrl);
    } catch {
      raiseError("INVALID_OPTIONS", "session.uiModuleUrl is not a valid URL.");

      return;
    }

    const container = document.getElementById(containerId);

    if (!container) {
      raiseError(
        "INVALID_OPTIONS",
        `No element found with id "${containerId}".`,
      );

      return;
    }

    if (machine.getState() !== SDK_STATE.IDLE) {
      raiseError("INVALID_STATE", "component already mounted or cannot mount");

      return;
    }

    iframe = createIframe(options.session.uiModuleUrl);

    loadTimeoutId = setTimeout(() => {
      loadTimeoutId = null;
      raiseError("IFRAME_LOAD_FAILED", "The UI module iframe failed to load.");
    }, 10_000);

    listener = (event: MessageEvent) => {
      if (event.origin !== expectedOrigin) return;

      if (!iframe || event.source !== iframe.contentWindow) return;

      const translated = translateApplePayEvent(event.data);

      if (translated === null) return;

      if (translated.type === "ready" && loadTimeoutId !== null) {
        clearTimeout(loadTimeoutId);
        loadTimeoutId = null;
      }

      machine.apply(translated);
    };

    window.addEventListener("message", listener);
    container.appendChild(iframe);
    machine.apply({ type: "mount" });
  };

  const unmount = () => {
    teardown();
    machine.apply({ type: "unmount" });
    callbacks = {};
  };

  return {
    mount,
    unmount,
  };
};
