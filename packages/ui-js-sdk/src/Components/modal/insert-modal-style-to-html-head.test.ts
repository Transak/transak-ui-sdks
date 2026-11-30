import { afterEach, describe, expect, it } from 'vitest';
import { generateModalCss } from './generate-modal-css';
import { insertModalStyleToHtmlHead } from './insert-modal-style-to-html-head';

describe('insertModalStyleToHtmlHead', () => {
  afterEach(() => {
    document.head.innerHTML = '';
  });

  it('appends the modal style with default dimensions and theme color', () => {
    const style = insertModalStyleToHtmlHead({ widgetUrl: 'https://global.transak.com' });

    expect(style.parentElement).toBe(document.head);
    expect(style.innerHTML).toBe(generateModalCss('1461db', '480px', '650px'));
  });

  it('appends the modal style with the configured dimensions and theme color', () => {
    const style = insertModalStyleToHtmlHead({
      widgetUrl: 'https://global.transak.com',
      themeColor: '000000',
      widgetWidth: '500px',
      widgetHeight: '700px',
    });

    expect(style.innerHTML).toBe(generateModalCss('000000', '500px', '700px'));
  });
});
