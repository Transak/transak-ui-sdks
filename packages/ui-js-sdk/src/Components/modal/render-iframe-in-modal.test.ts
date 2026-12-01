import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderIframeInModal } from './render-iframe-in-modal';

const widgetUrl = 'https://global.transak.com';

describe('renderIframeInModal', () => {
  afterEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  it('renders the modal with the close button and iframe', () => {
    const { styleElement, rootElement, iframeElement } = renderIframeInModal({ widgetUrl }, vi.fn());
    const modal = document.getElementById('transakModal');
    const closeButton = document.getElementById('transakCloseIcon');

    expect(styleElement.parentElement).toBe(document.head);
    expect(rootElement.id).toBe('transakRoot');
    expect(rootElement.parentElement).toBe(document.body);
    expect(modal?.parentElement).toBe(rootElement);
    expect(closeButton).toBeInstanceOf(HTMLButtonElement);
    expect(closeButton).toHaveAttribute('type', 'button');
    expect(closeButton?.parentElement).toBe(modal);
    expect(closeButton?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(iframeElement.parentElement).toBe(modal);
    expect(iframeElement.src).toContain(widgetUrl);
  });

  it('focuses the close button and returns the element focused before it opened', () => {
    const trigger = document.createElement('button');

    document.body.appendChild(trigger);
    trigger.focus();

    const { previouslyFocusedElement } = renderIframeInModal({ widgetUrl }, vi.fn());

    expect(previouslyFocusedElement).toBe(trigger);
    expect(document.getElementById('transakCloseIcon')).toHaveFocus();
  });

  it('requests a close when the backdrop is clicked', () => {
    const closeRequest = vi.fn();
    const { rootElement } = renderIframeInModal({ widgetUrl }, closeRequest);

    rootElement.click();

    expect(closeRequest).toHaveBeenCalledTimes(1);
  });

  it('requests a close once when the close button is clicked', () => {
    const closeRequest = vi.fn();

    renderIframeInModal({ widgetUrl }, closeRequest);
    document.getElementById('transakCloseIcon')?.click();

    expect(closeRequest).toHaveBeenCalledTimes(1);
  });
});
