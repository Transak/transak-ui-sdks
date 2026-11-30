import { afterEach, describe, expect, it } from 'vitest';
import { generateCustomContainerCss } from './generate-custom-container-css';
import { insertCustomContainerStyleToHtmlHead } from './insert-custom-container-style-to-html-head';

describe('insertCustomContainerStyleToHtmlHead', () => {
  afterEach(() => {
    document.head.innerHTML = '';
  });

  it('appends the custom container style to the document head', () => {
    const style = insertCustomContainerStyleToHtmlHead();

    expect(style.parentElement).toBe(document.head);
    expect(style.innerHTML).toBe(generateCustomContainerCss());
  });
});
