import { createRef } from 'react';
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KYC_EVENT } from '@transak/ui-components-core';

import { fireWebViewMessage, getWebViewPostedMessages } from '#test-setup/webview-mock';
import { TransakKyc } from './TransakKyc';
import type { TransakKycRef } from './TransakKyc';

const SESSION_ID = 'abc';
const ENVIRONMENT = 'STAGING';
const UI_MODULE_URL = 'https://kyc-stg.transak.com/?sessionId=abc';

const FLOW_STATE = {
  formId: 'personalDetails',
  step: 1,
  totalSteps: 3,
  canGoBack: false,
  canGoNext: true,
  isSubmitting: false,
};

const fire = (data: unknown) => {
  act(() => {
    fireWebViewMessage('transak-webview', JSON.stringify(data));
  });
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<TransakKyc> (RN)', () => {
  it('renders a WebView with the session url', () => {
    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const webview = screen.getByTestId('transak-webview');

    expect(webview.getAttribute('data-src')).toBe(UI_MODULE_URL);
  });

  it('fires onReady when the MFE posts the ready event', () => {
    const onReady = vi.fn();

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
      />,
    );

    fire({ event_id: KYC_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onStateChange with the flow state', () => {
    const onReady = vi.fn();
    const onStateChange = vi.fn();

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
        onStateChange={onStateChange}
      />,
    );

    fire({ event_id: KYC_EVENT.READY });
    fire({ event_id: KYC_EVENT.STATE_CHANGE, data: FLOW_STATE });

    expect(onStateChange).toHaveBeenCalledWith(FLOW_STATE);
  });

  it('fires onSuccess with the kyc status', () => {
    const onReady = vi.fn();
    const onSuccess = vi.fn();

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
        onSuccess={onSuccess}
      />,
    );

    fire({ event_id: KYC_EVENT.READY });
    fire({ event_id: KYC_EVENT.SUCCESS, data: { kycStatus: 'APPROVED' } });

    expect(onSuccess).toHaveBeenCalledWith({ kycStatus: 'APPROVED' });
  });

  it('fires onError with error payload', () => {
    const onReady = vi.fn();
    const onError = vi.fn();

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
        onError={onError}
      />,
    );

    fire({ event_id: KYC_EVENT.READY });
    fire({ event_id: KYC_EVENT.ERROR, data: { code: 'KYC_PROVIDER_UNAVAILABLE' } });

    expect(onError).toHaveBeenCalledWith({ code: 'KYC_PROVIDER_UNAVAILABLE' });
  });

  it('ignores malformed JSON payloads without throwing', () => {
    const onReady = vi.fn();

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
      />,
    );

    expect(() => {
      act(() => {
        fireWebViewMessage('transak-webview', 'not-json');
      });
    }).not.toThrow();
    expect(onReady).not.toHaveBeenCalled();
  });

  it('uses the latest callback after a re-render', () => {
    const firstOnReady = vi.fn();
    const { rerender } = render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={firstOnReady}
      />,
    );

    const secondOnReady = vi.fn();

    rerender(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={secondOnReady}
      />,
    );

    fire({ event_id: KYC_EVENT.READY });

    expect(firstOnReady).not.toHaveBeenCalled();
    expect(secondOnReady).toHaveBeenCalledTimes(1);
  });

  it('fires INVALID_STATE error when next is called before ready', () => {
    const ref = createRef<TransakKycRef>();
    const onError = vi.fn();

    render(
      <TransakKyc
        ref={ref}
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onError={onError}
      />,
    );

    act(() => {
      ref.current?.next();
    });

    expect(onError).toHaveBeenCalledWith({ code: 'INVALID_STATE' });
    expect(getWebViewPostedMessages('transak-webview')).toEqual([]);
  });

  it('sends next and back commands to the webview through the ref after ready', () => {
    const ref = createRef<TransakKycRef>();

    render(
      <TransakKyc
        ref={ref}
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    fire({ event_id: KYC_EVENT.READY });

    act(() => {
      ref.current?.next();
      ref.current?.back();
    });

    expect(getWebViewPostedMessages('transak-webview')).toEqual([
      JSON.stringify({ event_id: KYC_EVENT.NEXT }),
      JSON.stringify({ event_id: KYC_EVENT.BACK }),
    ]);
  });
});
