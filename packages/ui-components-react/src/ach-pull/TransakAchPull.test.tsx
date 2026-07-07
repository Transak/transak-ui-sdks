/* eslint-disable testing-library/no-node-access */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render } from '@testing-library/react';

import { ACH_PULL_EVENT } from '@transak/ui-components-core';

import { TransakAchPull } from './TransakAchPull';

const SESSION_ID = 'abc';
const ENVIRONMENT = 'STAGING';
const UI_MODULE_URL = 'https://ach-pull-stg.transak.com/?sessionId=abc';
const UI_MODULE_ORIGIN = 'https://ach-pull-stg.transak.com';

const findIframe = () => document.querySelector<HTMLIFrameElement>('iframe[data-transak-ui-module="ach-pull"]');

const postFromIframe = (data: unknown) => {
  const iframe = findIframe();
  const event = new MessageEvent('message', {
    data,
    origin: UI_MODULE_ORIGIN,
    source: iframe?.contentWindow as Window | null,
  });

  act(() => {
    window.dispatchEvent(event);
  });
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<TransakAchPull>', () => {
  it('renders a container div and mounts an iframe with the session url', () => {
    render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const iframe = findIframe();

    expect(iframe).not.toBeNull();
    expect(iframe?.src).toBe(UI_MODULE_URL);
  });

  it('fires onReady when the MFE signals ready', () => {
    const onReady = vi.fn();

    render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
      />,
    );

    postFromIframe({ event_id: ACH_PULL_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onClose when the widget is dismissed', () => {
    const onClose = vi.fn();

    render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onClose={onClose}
      />,
    );

    postFromIframe({ event_id: ACH_PULL_EVENT.READY });
    postFromIframe({ event_id: ACH_PULL_EVENT.CLOSED });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('uses the latest callback after a re-render without remounting', () => {
    const firstOnReady = vi.fn();
    const { rerender } = render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={firstOnReady}
      />,
    );

    const iframeBefore = findIframe();

    const secondOnReady = vi.fn();

    rerender(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={secondOnReady}
      />,
    );

    const iframeAfter = findIframe();

    expect(iframeAfter).toBe(iframeBefore);

    postFromIframe({ event_id: ACH_PULL_EVENT.READY });

    expect(firstOnReady).not.toHaveBeenCalled();
    expect(secondOnReady).toHaveBeenCalledTimes(1);
  });

  it('remounts when session changes', () => {
    const { rerender } = render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const firstIframe = findIframe();

    expect(firstIframe).not.toBeNull();

    const nextUrl = 'https://ach-pull-stg.transak.com/?sessionId=xyz';

    rerender(
      <TransakAchPull
        sessionId="xyz"
        environment={ENVIRONMENT}
      />,
    );

    const secondIframe = findIframe();

    expect(secondIframe).not.toBeNull();
    expect(secondIframe).not.toBe(firstIframe);
    expect(secondIframe?.src).toBe(nextUrl);
  });

  it('unmounting the component removes the iframe', () => {
    const { unmount } = render(
      <TransakAchPull
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    unmount();

    expect(findIframe()).toBeNull();
  });
});
