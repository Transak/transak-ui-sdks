import { describe, it, expect, vi } from 'vitest';

import { dispatchKycEvent } from './dispatch';
import type { TranslatedKycEvent } from './translate';
import type { KycCallbacks } from './types';

const buildCallbacks = () => {
  const callbacks: Required<KycCallbacks> = {
    onReady: vi.fn(),
    onStateChange: vi.fn(),
    onSubmitted: vi.fn(),
    onError: vi.fn(),
    onDismiss: vi.fn(),
  };

  return callbacks;
};

describe('dispatchKycEvent', () => {
  it('fires onReady for ready', () => {
    const callbacks = buildCallbacks();

    dispatchKycEvent({ type: 'ready' }, callbacks);

    expect(callbacks.onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onStateChange with the flow state', () => {
    const callbacks = buildCallbacks();
    const payload = { canGoBack: true, canGoNext: false, isSubmitting: false, name: 'Personal details', ctaText: null };

    dispatchKycEvent({ type: 'state-change', payload }, callbacks);

    expect(callbacks.onStateChange).toHaveBeenCalledWith(payload);
  });

  it('fires onSubmitted with the kyc status', () => {
    const callbacks = buildCallbacks();

    dispatchKycEvent({ type: 'submitted', payload: { kycStatus: 'APPROVED' } }, callbacks);

    expect(callbacks.onSubmitted).toHaveBeenCalledWith({ kycStatus: 'APPROVED' });
  });

  it('fires onError with the error unchanged', () => {
    const callbacks = buildCallbacks();
    const payload = { code: 'STEP_SUBMIT_FAILED', message: 'Invalid phone number' };

    dispatchKycEvent({ type: 'error', payload }, callbacks);

    expect(callbacks.onError).toHaveBeenCalledWith(payload);
  });

  it('fires onDismiss for dismiss', () => {
    const callbacks = buildCallbacks();

    dispatchKycEvent({ type: 'dismiss' }, callbacks);

    expect(callbacks.onDismiss).toHaveBeenCalledTimes(1);
  });

  it('ignores unknown event types', () => {
    const callbacks = buildCallbacks();

    dispatchKycEvent({ type: 'unknown' } as unknown as TranslatedKycEvent, callbacks);

    expect(callbacks.onReady).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();
  });

  it('tolerates missing callbacks', () => {
    expect(() => dispatchKycEvent({ type: 'ready' }, {})).not.toThrow();
  });
});
