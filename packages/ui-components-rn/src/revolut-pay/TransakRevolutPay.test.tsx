import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { Linking } from 'react-native';

import { REVOLUT_PAY_EVENT } from '@transak/ui-components-core';

import { emitAppState, emitUrl, listenerCounts } from '#test-setup/react-native-mock';
import { fireWebViewMessage, getWebViewPostedMessages } from '#test-setup/webview-mock';
import { getRevolutReturnParams, isRevolutTopFrameLoad, TransakRevolutPay } from './TransakRevolutPay';

const SESSION_ID = 'abc';
const ENVIRONMENT = 'STAGING';
const UI_MODULE_URL = 'https://revolut-pay-stg.transak.com/?sessionId=abc';
const SDK_NAME_PARAM = 'sdkName=%40transak%2Fui-components-rn';

const REVOLUT_LINK = 'https://sandbox-checkout.revolut.com/revolut-pay/order/tok_1';
const RETURN_URL = 'partnerapp://checkout?moduleSessionId=ms_1';
const RETURN_LINK_WAIT_MS = 1000;

const resumeMessages = () =>
  getWebViewPostedMessages('transak-webview')
    .map((message) => JSON.parse(message) as { event_id: string; data: unknown })
    .filter((message) => message.event_id === REVOLUT_PAY_EVENT.RESUME);

const flushPromises = () =>
  act(async () => {
    await Promise.resolve();
  });

const fire = (data: unknown) => {
  act(() => {
    fireWebViewMessage('transak-webview', JSON.stringify(data));
  });
};

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('<TransakRevolutPay> (RN)', () => {
  it('renders a WebView with the session url', () => {
    render(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
      />,
    );

    const webview = screen.getByTestId('transak-webview');

    expect(webview.getAttribute('data-src')).toBe(`${UI_MODULE_URL}&${SDK_NAME_PARAM}`);
  });

  it('adds the paymentToken to the WebView url when given', () => {
    render(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        paymentToken="tok-1"
      />,
    );

    expect(screen.getByTestId('transak-webview').getAttribute('data-src')).toBe(`${UI_MODULE_URL}&paymentToken=tok-1&${SDK_NAME_PARAM}`);
  });

  it('fires onReady when the MFE posts the ready event', () => {
    const onReady = vi.fn();

    render(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
      />,
    );

    fire({ event_id: REVOLUT_PAY_EVENT.READY });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onClick when the MFE posts the button click event', () => {
    const onClick = vi.fn();

    render(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onClick={onClick}
      />,
    );

    fire({ event_id: REVOLUT_PAY_EVENT.CLICK });

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('fires onSuccess with the requestId', () => {
    const onReady = vi.fn();
    const onSuccess = vi.fn();

    render(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={onReady}
        onSuccess={onSuccess}
      />,
    );

    fire({ event_id: REVOLUT_PAY_EVENT.READY });
    fire({
      event_id: REVOLUT_PAY_EVENT.SUCCESS,
      data: { requestId: 'req_7' },
    });

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req_7' });
  });

  it('ignores malformed JSON payloads without throwing', () => {
    const onReady = vi.fn();

    render(
      <TransakRevolutPay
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
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={firstOnReady}
      />,
    );

    const secondOnReady = vi.fn();

    rerender(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onReady={secondOnReady}
      />,
    );

    fire({ event_id: REVOLUT_PAY_EVENT.READY });

    expect(firstOnReady).not.toHaveBeenCalled();
    expect(secondOnReady).toHaveBeenCalledTimes(1);
  });

  it('keeps forwarding errors after success', () => {
    const onSuccess = vi.fn();
    const onError = vi.fn();

    render(
      <TransakRevolutPay
        sessionId={SESSION_ID}
        environment={ENVIRONMENT}
        onSuccess={onSuccess}
        onError={onError}
      />,
    );

    fire({ event_id: REVOLUT_PAY_EVENT.READY });
    fire({ event_id: REVOLUT_PAY_EVENT.SUCCESS, data: { requestId: 'req-1' } });
    fire({ event_id: REVOLUT_PAY_EVENT.ERROR, data: { code: 'PAYMENT_CAPTURE_FAILED', message: 'Payment declined' } });

    expect(onSuccess).toHaveBeenCalledWith({ requestId: 'req-1' });
    expect(onError).toHaveBeenCalledWith({ code: 'PAYMENT_CAPTURE_FAILED', message: 'Payment declined' });
  });

  describe('Revolut Pay link', () => {
    const renderAndOpenLink = async ({ onReady, onError }: { onReady?: () => void; onError?: () => void } = {}) => {
      const utils = render(
        <TransakRevolutPay
          sessionId={SESSION_ID}
          environment={ENVIRONMENT}
          onReady={onReady}
          onError={onError}
        />,
      );

      fire({ event_id: REVOLUT_PAY_EVENT.OPEN_LINK, data: { url: REVOLUT_LINK } });
      await flushPromises();

      return utils;
    };

    it('opens the link natively without telling the partner', async () => {
      const openURL = vi.spyOn(Linking, 'openURL');
      const onReady = vi.fn();
      const onError = vi.fn();

      await renderAndOpenLink({ onReady, onError });

      expect(openURL).toHaveBeenCalledWith(REVOLUT_LINK);
      expect(onReady).not.toHaveBeenCalled();
      expect(onError).not.toHaveBeenCalled();
    });

    it('ignores an open link event without a url', async () => {
      const openURL = vi.spyOn(Linking, 'openURL');

      render(
        <TransakRevolutPay
          sessionId={SESSION_ID}
          environment={ENVIRONMENT}
        />,
      );

      fire({ event_id: REVOLUT_PAY_EVENT.OPEN_LINK, data: {} });
      await flushPromises();

      expect(openURL).not.toHaveBeenCalled();
    });

    it('sends onError and resumes the module when the link cannot be opened', async () => {
      vi.spyOn(Linking, 'openURL').mockRejectedValueOnce(new Error('No app'));
      const onError = vi.fn();

      await renderAndOpenLink({ onError });

      expect(onError).toHaveBeenCalledWith({ code: 'REVOLUT_PAY_LINK_OPEN_FAILED', message: 'No app' });
      expect(resumeMessages()).toEqual([{ event_id: REVOLUT_PAY_EVENT.RESUME, data: {} }]);
    });

    it('resumes with the Revolut return values when the return link arrives', async () => {
      await renderAndOpenLink();

      act(() => {
        emitUrl(`${RETURN_URL}&_rp_oid=tok_1&_rp_dos=guest_card_checkout_screen`);
      });

      expect(resumeMessages()).toEqual([{ event_id: REVOLUT_PAY_EVENT.RESUME, data: { _rp_oid: 'tok_1', _rp_dos: 'guest_card_checkout_screen' } }]);
    });

    describe('when the app comes back', () => {
      const leaveAndComeBack = () => {
        act(() => {
          emitAppState('inactive');
          emitAppState('background');
          emitAppState('active');
        });
      };

      it('waits for the return link and resumes with its values', async () => {
        vi.useFakeTimers();
        await renderAndOpenLink();

        leaveAndComeBack();

        act(() => {
          vi.advanceTimersByTime(RETURN_LINK_WAIT_MS - 1);
          emitUrl(`${RETURN_URL}&_rp_dos=guest_card_checkout_screen`);
          vi.advanceTimersByTime(RETURN_LINK_WAIT_MS);
        });

        expect(resumeMessages()).toEqual([{ event_id: REVOLUT_PAY_EVENT.RESUME, data: { _rp_dos: 'guest_card_checkout_screen' } }]);
      });

      it('resumes without return values when no return link arrives in time', async () => {
        vi.useFakeTimers();
        await renderAndOpenLink();

        leaveAndComeBack();

        act(() => {
          vi.advanceTimersByTime(RETURN_LINK_WAIT_MS - 1);
        });

        expect(resumeMessages()).toEqual([]);

        act(() => {
          vi.advanceTimersByTime(1);
        });

        expect(resumeMessages()).toEqual([{ event_id: REVOLUT_PAY_EVENT.RESUME, data: {} }]);
      });

      it('stops waiting when the app leaves again', async () => {
        vi.useFakeTimers();
        await renderAndOpenLink();

        leaveAndComeBack();

        act(() => {
          emitAppState('background');
          vi.advanceTimersByTime(RETURN_LINK_WAIT_MS);
        });

        expect(resumeMessages()).toEqual([]);

        act(() => {
          emitAppState('active');
          vi.advanceTimersByTime(RETURN_LINK_WAIT_MS);
        });

        expect(resumeMessages()).toHaveLength(1);
      });

      it('resumes once when the return link also arrives', async () => {
        vi.useFakeTimers();
        await renderAndOpenLink();

        leaveAndComeBack();

        act(() => {
          emitUrl(RETURN_URL);
          vi.advanceTimersByTime(RETURN_LINK_WAIT_MS);
          emitAppState('background');
          emitAppState('active');
          vi.advanceTimersByTime(RETURN_LINK_WAIT_MS);
        });

        expect(resumeMessages()).toHaveLength(1);
      });

      it('stops waiting on unmount', async () => {
        vi.useFakeTimers();
        const { unmount } = await renderAndOpenLink();

        leaveAndComeBack();
        unmount();

        act(() => {
          vi.advanceTimersByTime(RETURN_LINK_WAIT_MS);
        });

        expect(resumeMessages()).toEqual([]);
      });
    });

    it('does not resume when the app never left the foreground', async () => {
      await renderAndOpenLink();

      act(() => {
        emitAppState('inactive');
        emitAppState('active');
      });

      expect(resumeMessages()).toEqual([]);
    });

    it('does not resume when no link is open', () => {
      render(
        <TransakRevolutPay
          sessionId={SESSION_ID}
          environment={ENVIRONMENT}
        />,
      );

      act(() => {
        emitUrl(`${RETURN_URL}&_rp_s=true`);
      });

      expect(resumeMessages()).toEqual([]);
    });

    it('removes its listeners on unmount', async () => {
      const before = listenerCounts();
      const { unmount } = await renderAndOpenLink();

      expect(listenerCounts()).toEqual({ url: before.url + 1, appState: before.appState + 1 });

      unmount();

      expect(listenerCounts()).toEqual(before);
    });
  });

  it.each([
    ['partnerapp://checkout?moduleSessionId=ms_1&_rp_oid=tok_1&_rp_dos=a%20b#x', { _rp_oid: 'tok_1', _rp_dos: 'a b' }],
    ['partnerapp://checkout?_rp_fr=Card+declined&_rp_s=', { _rp_fr: 'Card declined', _rp_s: '' }],
    ['partnerapp://checkout?_rp_fr=%E0%A4%A', { _rp_fr: '%E0%A4%A' }],
    ['partnerapp://checkout?moduleSessionId=ms_1', {}],
    ['partnerapp://checkout', {}],
  ])('reads the Revolut return values from %s', (url, params) => {
    expect(getRevolutReturnParams(url)).toEqual(params);
  });

  it.each([
    ['https://sandbox-merchant.revolut.com/page-revolut-pay.html', true, true],
    ['https://checkout.revolut.com:443/pay', true, true],
    ['https://revolut.com/', undefined, true],
    ['https://merchant.revolut.com/embed', false, false],
    ['https://revolut-pay-stg.transak.com/?sessionId=abc', true, false],
    ['https://notrevolut.com/', true, false],
    ['https://revolut.com.evil.io/', true, false],
  ])('treats %s with isTopFrame %s as a blocked Revolut top-frame load: %s', (url, isTopFrame, isBlocked) => {
    expect(isRevolutTopFrameLoad({ url, isTopFrame })).toBe(isBlocked);
  });
});
