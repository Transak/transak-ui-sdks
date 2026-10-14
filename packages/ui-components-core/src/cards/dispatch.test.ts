import { describe, it, expect, vi } from 'vitest';

import { dispatchCardEvent } from './dispatch';
import type { TranslatedCardEvent } from './translate';
import type { CardCallbacks } from './types';

const buildCallbacks = () => {
  const callbacks: Required<CardCallbacks> = {
    onReady: vi.fn(),
    onChange: vi.fn(),
    onSuccess: vi.fn(),
    onError: vi.fn(),
  };

  return callbacks;
};

describe('dispatchCardEvent', () => {
  it('fires onReady for ready', () => {
    const callbacks = buildCallbacks();

    dispatchCardEvent({ type: 'ready' }, callbacks);

    expect(callbacks.onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onChange with the card state', () => {
    const callbacks = buildCallbacks();

    dispatchCardEvent({ type: 'change', payload: { isValid: false, errorCode: 'BIN_BLOCKED' } }, callbacks);

    expect(callbacks.onChange).toHaveBeenCalledWith({ isValid: false, errorCode: 'BIN_BLOCKED' });
  });

  it('fires onSuccess with the request id', () => {
    const callbacks = buildCallbacks();

    dispatchCardEvent({ type: 'success', payload: { requestId: 'req-1' } }, callbacks);

    expect(callbacks.onSuccess).toHaveBeenCalledWith({ requestId: 'req-1' });
  });

  it('fires onError with the error unchanged', () => {
    const callbacks = buildCallbacks();

    dispatchCardEvent({ type: 'error', payload: { code: 'PAYMENT_CAPTURE_FAILED' } }, callbacks);

    expect(callbacks.onError).toHaveBeenCalledWith({ code: 'PAYMENT_CAPTURE_FAILED' });
  });

  it('ignores unknown event types', () => {
    const callbacks = buildCallbacks();

    dispatchCardEvent({ type: 'unknown' } as unknown as TranslatedCardEvent, callbacks);

    expect(callbacks.onReady).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();
  });

  it('tolerates missing callbacks', () => {
    expect(() => dispatchCardEvent({ type: 'ready' }, {})).not.toThrow();
  });
});
