import { describe, it, expect, vi } from 'vitest';

import { dispatchApplePayEvent } from './dispatch';
import type { TranslatedApplePayEvent } from './translate';
import type { ApplePayCallbacks } from './types';

const buildCallbacks = () => {
  const callbacks: Required<ApplePayCallbacks> = {
    onReady: vi.fn(),
    onClick: vi.fn(),
    onSuccess: vi.fn(),
    onError: vi.fn(),
  };

  return callbacks;
};

describe('dispatchApplePayEvent', () => {
  it('fires onReady for ready', () => {
    const callbacks = buildCallbacks();

    dispatchApplePayEvent({ type: 'ready' }, callbacks);

    expect(callbacks.onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onClick for click', () => {
    const callbacks = buildCallbacks();

    dispatchApplePayEvent({ type: 'click' }, callbacks);

    expect(callbacks.onClick).toHaveBeenCalledTimes(1);
    expect(callbacks.onReady).not.toHaveBeenCalled();
  });

  it('fires onSuccess with the request id', () => {
    const callbacks = buildCallbacks();

    dispatchApplePayEvent({ type: 'success', payload: { requestId: 'req-1' } }, callbacks);

    expect(callbacks.onSuccess).toHaveBeenCalledWith({ requestId: 'req-1' });
  });

  it('fires onError with the error unchanged', () => {
    const callbacks = buildCallbacks();

    dispatchApplePayEvent({ type: 'error', payload: { code: 'PAYMENT_FAILED' } }, callbacks);

    expect(callbacks.onError).toHaveBeenCalledWith({ code: 'PAYMENT_FAILED' });
  });

  it('ignores unknown event types', () => {
    const callbacks = buildCallbacks();

    dispatchApplePayEvent({ type: 'unknown' } as unknown as TranslatedApplePayEvent, callbacks);

    expect(callbacks.onReady).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();
  });

  it('tolerates missing callbacks', () => {
    expect(() => dispatchApplePayEvent({ type: 'ready' }, {})).not.toThrow();
  });
});
