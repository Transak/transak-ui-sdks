import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderIframeInModal } from './render-iframe-in-modal';

const widgetUrl = 'https://global.transak.com';

describe('renderIframeInModal', () => {
  afterEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  it('renders the modal with the close icon and iframe', () => {
    const { styleElement, rootElement, iframeElement } = renderIframeInModal({ widgetUrl }, vi.fn());
    const modal = document.getElementById('transakModal');

    expect(styleElement.parentElement).toBe(document.head);
    expect(rootElement.id).toBe('transakRoot');
    expect(rootElement.parentElement).toBe(document.body);
    expect(modal?.parentElement).toBe(rootElement);
    expect(document.getElementById('transakCloseIcon')?.parentElement).toBe(modal);
    expect(iframeElement.parentElement).toBe(modal);
    expect(iframeElement.src).toContain(widgetUrl);
  });

  it('requests a close when the backdrop is clicked', () => {
    const closeRequest = vi.fn();
    const { rootElement } = renderIframeInModal({ widgetUrl }, closeRequest);

    rootElement.click();

    expect(closeRequest).toHaveBeenCalledTimes(1);
  });

  it('requests a close when the close icon is clicked', () => {
    const closeRequest = vi.fn();

    renderIframeInModal({ widgetUrl }, closeRequest);
    document.getElementById('transakCloseIcon')?.dispatchEvent(new MouseEvent('click'));

    expect(closeRequest).toHaveBeenCalledTimes(1);
  });
});
