import { describe, expect, it } from 'vitest';
import { generateModalCss } from './generate-modal-css';

describe('generateModalCss', () => {
  it('uses the theme color, width and height', () => {
    const css = generateModalCss('ff0000', '400px', '600px');

    expect(css).toContain('width: 400px;');
    expect(css).toContain('height: calc(600px - 24px);');
    expect(css).toContain('color: #ff0000;');
    expect(css).toContain('background: #ff0000;');
  });

  it('offsets the modal by the close icon height', () => {
    const css = generateModalCss('1461db', '480px', '650px');

    expect(css).toContain('transform: translate(-50%, calc(-50% - 12px));');
    expect(css).toContain('margin-top: 24px;');
    expect(css).toContain('height: 36px;');
    expect(css).toContain('top: -24px;');
  });

  it('resets the close button and sizes its icon', () => {
    const css = generateModalCss('1461db', '480px', '650px');

    expect(css).toContain('padding: 0;');
    expect(css).toContain('border: none;');
    expect(css).toContain('#transakCloseIcon svg {');
  });
});
