import { closeIcon } from 'Assets/svg/close-icon';
import { generateGlobalTransakUrl } from 'Utils/generate-global-transak-url';
import { createIframe } from 'Utils/create-iframe';
import type { TransakConfig } from 'Types/sdk-config.types';
import { insertModalStyleToHtmlHead } from './insert-modal-style-to-html-head';

export function renderIframeInModal(config: TransakConfig, closeRequest: () => void) {
  const previouslyFocusedElement = document.activeElement;
  const styleElement = insertModalStyleToHtmlHead(config);
  const rootElement = document.createElement('div');
  const modal = document.createElement('div');
  const closeButton = document.createElement('button');
  const iframeElement = createIframe(generateGlobalTransakUrl(config));

  Object.assign(modal, {
    id: 'transakModal',
  });

  Object.assign(closeButton, {
    id: 'transakCloseIcon',
    type: 'button',
    innerHTML: closeIcon,
  });

  closeButton.setAttribute('aria-label', 'Close');
  closeButton.addEventListener('click', (event) => {
    event.stopPropagation();
    closeRequest();
  });

  modal.append(closeButton, iframeElement);

  Object.assign(rootElement, {
    id: 'transakRoot',
    onclick: () => closeRequest(),
  });

  rootElement.appendChild(modal);

  document.getElementsByTagName('body')[0].appendChild(rootElement);
  closeButton.focus();

  return { styleElement, rootElement, iframeElement, previouslyFocusedElement };
}
