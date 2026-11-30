import { afterEach, describe, expect, it } from 'vitest';
import { renderIframeInCustomContainer } from './render-iframe-in-custom-container';

const widgetUrl = 'https://global.transak.com';

describe('renderIframeInCustomContainer', () => {
  afterEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  it('renders the iframe inside the container', () => {
    const container = document.createElement('div');

    container.id = 'transakContainer';
    document.body.appendChild(container);

    const { styleElement, iframeElement } = renderIframeInCustomContainer({ widgetUrl, containerId: 'transakContainer' });

    expect(styleElement.parentElement).toBe(document.head);
    expect(iframeElement.parentElement).toBe(container);
    expect(iframeElement.src).toContain(widgetUrl);
  });

  it('throws when the container does not exist', () => {
    expect(() => renderIframeInCustomContainer({ widgetUrl, containerId: 'missing' })).toThrow('[Transak SDK] => Please enter a valid containerId');
  });

  it('creates a detached iframe without a containerId', () => {
    const { iframeElement } = renderIframeInCustomContainer({ widgetUrl });

    expect(iframeElement.parentElement).toBeNull();
  });
});
