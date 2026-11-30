import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderIframeInModal } from './render-iframe-in-modal';

const widgetUrl = 'https://global.transak.com';

describe('renderIframeInModal keyboard access', () => {
  afterEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  it('focuses the close button on the first Tab', async () => {
    renderIframeInModal({ widgetUrl }, vi.fn());

    await userEvent.tab();

    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it.each(['{Enter}', ' '])('requests a close once when %j is pressed on the focused close button', async (key) => {
    const closeRequest = vi.fn();

    renderIframeInModal({ widgetUrl }, closeRequest);
    await userEvent.tab();
    await userEvent.keyboard(key);

    expect(closeRequest).toHaveBeenCalledTimes(1);
  });
});
