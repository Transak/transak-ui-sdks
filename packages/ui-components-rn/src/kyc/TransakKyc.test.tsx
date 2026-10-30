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
  canGoBack: false,
  canGoNext: true,
  isSubmitting: false,
  name: 'Personal details',
  ctaText: 'Continue',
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

  it('fires onSubmitted with the kyc status', () => {
    const onReady = vi.fn();
    const onSubmitted = vi.fn();

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
        onSubmitted={onSubmitted}
      />,
    );

    fire({ event_id: KYC_EVENT.READY });
    fire({ event_id: KYC_EVENT.SUBMITTED, data: { kycStatus: 'APPROVED' } });

    expect(onSubmitted).toHaveBeenCalledWith({ kycStatus: 'APPROVED' });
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

  it('fires onDismiss when the user leaves a wait screen', () => {
    const onDismiss = vi.fn();

    render(
      <TransakKyc
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onDismiss={onDismiss}
      />,
    );

    fire({ event_id: KYC_EVENT.READY });
    fire({ event_id: KYC_EVENT.DISMISS });

    expect(onDismiss).toHaveBeenCalledTimes(1);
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

  it('sends next before ready without an error', () => {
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

    expect(onError).not.toHaveBeenCalled();
    expect(getWebViewPostedMessages('transak-webview')).toEqual([JSON.stringify({ event_id: KYC_EVENT.NEXT })]);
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

  it('keeps relaying state changes and commands after a step error', () => {
    const ref = createRef<TransakKycRef>();
    const onStateChange = vi.fn();
    const onError = vi.fn();

    render(
      <TransakKyc
        ref={ref}
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onStateChange={onStateChange}
        onError={onError}
      />,
    );

    fire({ event_id: KYC_EVENT.READY });
    fire({ event_id: KYC_EVENT.ERROR, data: { code: 'STEP_SUBMIT_FAILED', message: 'Invalid phone number' } });
    fire({ event_id: KYC_EVENT.STATE_CHANGE, data: FLOW_STATE });

    act(() => {
      ref.current?.next();
    });

    expect(onError).toHaveBeenCalledWith({ code: 'STEP_SUBMIT_FAILED', message: 'Invalid phone number' });
    expect(onStateChange).toHaveBeenCalledWith(FLOW_STATE);
    expect(getWebViewPostedMessages('transak-webview')).toContain(JSON.stringify({ event_id: KYC_EVENT.NEXT }));
  });
});
