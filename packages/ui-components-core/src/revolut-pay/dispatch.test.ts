import { describe, it, expect, vi } from 'vitest';

import { dispatchRevolutPayEvent } from './dispatch';
import type { TranslatedRevolutPayEvent } from './translate';
import type { RevolutPayCallbacks } from './types';

const buildCallbacks = () => {
  const callbacks: Required<RevolutPayCallbacks> = {
    onReady: vi.fn(),
    onClick: vi.fn(),
    onSuccess: vi.fn(),
    onError: vi.fn(),
  };

  return callbacks;
};

describe('dispatchRevolutPayEvent', () => {
  it('fires onReady for ready', () => {
    const callbacks = buildCallbacks();

    dispatchRevolutPayEvent({ type: 'ready' }, callbacks);

    expect(callbacks.onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onClick for click', () => {
    const callbacks = buildCallbacks();

    dispatchRevolutPayEvent({ type: 'click' }, callbacks);

    expect(callbacks.onClick).toHaveBeenCalledTimes(1);
    expect(callbacks.onReady).not.toHaveBeenCalled();
  });

  it('fires onSuccess with the request id', () => {
    const callbacks = buildCallbacks();

    dispatchRevolutPayEvent({ type: 'success', payload: { requestId: 'req-1' } }, callbacks);

    expect(callbacks.onSuccess).toHaveBeenCalledWith({ requestId: 'req-1' });
  });

  it('fires onError with the error unchanged', () => {
    const callbacks = buildCallbacks();

    dispatchRevolutPayEvent({ type: 'error', payload: { code: 'PAYMENT_CAPTURE_FAILED', message: 'Payment declined' } }, callbacks);

    expect(callbacks.onError).toHaveBeenCalledWith({ code: 'PAYMENT_CAPTURE_FAILED', message: 'Payment declined' });
  });

  it('ignores unknown event types', () => {
    const callbacks = buildCallbacks();

    dispatchRevolutPayEvent({ type: 'unknown' } as unknown as TranslatedRevolutPayEvent, callbacks);

    expect(callbacks.onReady).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();
  });

  it('tolerates missing callbacks', () => {
    expect(() => dispatchRevolutPayEvent({ type: 'ready' }, {})).not.toThrow();
  });
});
