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

  it('focuses the close button when the modal opens', () => {
    renderIframeInModal({ widgetUrl }, vi.fn());

    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it.each(['{Enter}', ' '])('requests a close once when %j is pressed on the focused close button', async (key) => {
    const closeRequest = vi.fn();

    renderIframeInModal({ widgetUrl }, closeRequest);
    await userEvent.keyboard(key);

    expect(closeRequest).toHaveBeenCalledTimes(1);
  });
});
