import events from 'events';
import { Events } from 'Constants/events';
import { renderIframeInCustomContainer } from 'Components/custom-container/render-iframe-in-custom-container';
import { renderIframeInModal } from 'Components/modal/render-iframe-in-modal';
import type { TransakConfig } from 'Types/sdk-config.types';

const eventEmitter = new events.EventEmitter();

const WIDGET_ALREADY_OPEN_ERROR = '[Transak SDK] => A Transak widget is already open. Close it before opening another.';

const widgetSlot: { instance?: Transak } = {};

class Transak {
  readonly #config: TransakConfig;

  #styleElement?: HTMLStyleElement;

  #rootElement?: HTMLDivElement;

  #iframeElement?: HTMLIFrameElement;

  #previouslyFocusedElement?: Element | null;

  #isInitialized = false;

  static readonly EVENTS = Events;

  constructor(transakConfig: TransakConfig) {
    if (!transakConfig?.widgetUrl) throw new Error('[Transak SDK] => widgetUrl is required');

    if (widgetSlot.instance) {
      throw new Error(WIDGET_ALREADY_OPEN_ERROR);
    }

    this.#config = transakConfig;
    widgetSlot.instance = this;
  }

  static on = (type: keyof typeof Events, cb: (data: unknown) => void) => {
    if (Events[type]) {
      eventEmitter.on(type, cb);
    }
  };

  init = () => {
    if (!this.#isInitialized) {
      if (widgetSlot.instance && widgetSlot.instance !== this) throw new Error(WIDGET_ALREADY_OPEN_ERROR);

      widgetSlot.instance = this;

      try {
        this.#renderIframe();
      } catch (error) {
        this.#freeSlot();

        throw error;
      }

      this.#isInitialized = true;
    }
  };

  cleanup = () => {
    this.#styleElement?.remove();
    this.#removeEventListener();
    this.#iframeElement?.remove();
    this.#isInitialized = false;
    this.#freeSlot();
    this.#restoreFocus();
  };

  close = () => {
    this.#styleElement?.remove();
    this.#rootElement?.remove();
    this.#removeEventListener();
    this.#iframeElement = undefined;
    this.#isInitialized = false;
    this.#freeSlot();
    this.#restoreFocus();
  };

  #freeSlot = () => {
    if (widgetSlot.instance === this) widgetSlot.instance = undefined;
  };

  #restoreFocus = () => {
    const element = this.#previouslyFocusedElement;

    this.#previouslyFocusedElement = undefined;

    if (element instanceof HTMLElement && element.isConnected) element.focus();
  };

  #renderIframe = () => {
    window.addEventListener('message', this.#handleMessage);

    if (this.#config.containerId) {
      const { styleElement, iframeElement } = renderIframeInCustomContainer(this.#config);

      this.#styleElement = styleElement;
      this.#iframeElement = iframeElement;
    } else {
      const { styleElement, rootElement, iframeElement, previouslyFocusedElement } = renderIframeInModal(this.#config, this.#closeRequest);

      this.#styleElement = styleElement;
      this.#rootElement = rootElement;
      this.#iframeElement = iframeElement;
      this.#previouslyFocusedElement = previouslyFocusedElement;
    }
  };

  #closeRequest = () => {
    this.#iframeElement?.contentWindow?.postMessage({ event_id: Events.TRANSAK_WIDGET_CLOSE_REQUEST }, '*');
  };

  #removeEventListener = () => {
    eventEmitter.removeAllListeners();
    window.removeEventListener('message', this.#handleMessage);
  };

  #handleMessage = (event: MessageEvent<{ event_id: Events; data: unknown }>) => {
    if (event?.data?.event_id && this.#isInitialized) {
      eventEmitter.emit(event.data.event_id, event.data.data);
    }
  };
}

export { Transak };
