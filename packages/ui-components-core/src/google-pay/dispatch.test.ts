import { describe, it, expect, vi } from 'vitest';

import { dispatchGooglePayEvent } from './dispatch';
import type { TranslatedGooglePayEvent } from './translate';
import type { GooglePayCallbacks } from './types';

const buildCallbacks = () => {
  const callbacks: Required<GooglePayCallbacks> = {
    onReady: vi.fn(),
    onClick: vi.fn(),
    onSuccess: vi.fn(),
    onError: vi.fn(),
  };

  return callbacks;
};

describe('dispatchGooglePayEvent', () => {
  it('fires onReady for ready', () => {
    const callbacks = buildCallbacks();

    dispatchGooglePayEvent({ type: 'ready' }, callbacks);

    expect(callbacks.onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onClick for click', () => {
    const callbacks = buildCallbacks();

    dispatchGooglePayEvent({ type: 'click' }, callbacks);

    expect(callbacks.onClick).toHaveBeenCalledTimes(1);
    expect(callbacks.onReady).not.toHaveBeenCalled();
  });

  it('fires onSuccess with the request id', () => {
    const callbacks = buildCallbacks();

    dispatchGooglePayEvent({ type: 'success', payload: { requestId: 'req-1' } }, callbacks);

    expect(callbacks.onSuccess).toHaveBeenCalledWith({ requestId: 'req-1' });
  });

  it('fires onError with the error unchanged', () => {
    const callbacks = buildCallbacks();

    dispatchGooglePayEvent({ type: 'error', payload: { code: 'PAYMENT_FAILED' } }, callbacks);

    expect(callbacks.onError).toHaveBeenCalledWith({ code: 'PAYMENT_FAILED' });
  });

  it('ignores unknown event types', () => {
    const callbacks = buildCallbacks();

    dispatchGooglePayEvent({ type: 'unknown' } as unknown as TranslatedGooglePayEvent, callbacks);

    expect(callbacks.onReady).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();
  });

  it('tolerates missing callbacks', () => {
    expect(() => dispatchGooglePayEvent({ type: 'ready' }, {})).not.toThrow();
  });
});
