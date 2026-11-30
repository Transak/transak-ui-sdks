import { describe, expect, it } from 'vitest';
import { generateCustomContainerCss } from './generate-custom-container-css';

describe('generateCustomContainerCss', () => {
  it('makes the iframe fill its container without a border', () => {
    const css = generateCustomContainerCss();

    expect(css).toContain('#transakIframe');
    expect(css).toContain('width: 100%;');
    expect(css).toContain('height: 100%;');
    expect(css).toContain('border: none;');
  });
});
