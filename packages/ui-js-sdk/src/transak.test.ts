import { afterEach, describe, expect, it, vi } from 'vitest';
import { Events } from 'Constants/events';
import { Transak } from './transak';

const widgetUrl = 'https://global.transak.com';

function postTransakMessage(data: unknown) {
  window.dispatchEvent(new MessageEvent('message', { data }));
}

describe('Transak', () => {
  let transak: Transak | undefined;

  afterEach(() => {
    transak?.close();
    transak = undefined;
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  it('exposes the events', () => {
    expect(Transak.EVENTS).toBe(Events);
  });

  it('throws without a widgetUrl', () => {
    expect(() => new Transak({ widgetUrl: '' })).toThrow('[Transak SDK] => widgetUrl is required');
  });

  it('renders the widget in a modal once', () => {
    transak = new Transak({ widgetUrl });

    transak.init();
    transak.init();

    expect(document.querySelectorAll('#transakRoot')).toHaveLength(1);
    expect(document.querySelectorAll('#transakIframe')).toHaveLength(1);
  });

  it('renders the widget in the custom container', () => {
    const container = document.createElement('div');

    container.id = 'transakContainer';
    document.body.appendChild(container);
    transak = new Transak({ widgetUrl, containerId: 'transakContainer' });

    transak.init();

    expect(document.getElementById('transakRoot')).toBeNull();
    expect(document.getElementById('transakIframe')?.parentElement).toBe(container);
  });

  it('emits widget events to subscribers', () => {
    const callback = vi.fn();

    transak = new Transak({ widgetUrl });
    Transak.on(Events.TRANSAK_ORDER_SUCCESSFUL, callback);
    transak.init();

    postTransakMessage({ event_id: Events.TRANSAK_ORDER_SUCCESSFUL, data: { id: 'order' } });

    expect(callback).toHaveBeenCalledWith({ id: 'order' });
  });

  it('ignores subscriptions to unknown events', () => {
    const callback = vi.fn();

    transak = new Transak({ widgetUrl });
    Transak.on('UNKNOWN' as keyof typeof Events, callback);
    transak.init();

    postTransakMessage({ event_id: 'UNKNOWN' });

    expect(callback).not.toHaveBeenCalled();
  });

  it('ignores messages without an event id', () => {
    const callback = vi.fn();

    transak = new Transak({ widgetUrl });
    Transak.on(Events.TRANSAK_ORDER_CREATED, callback);
    transak.init();

    postTransakMessage(null);
    postTransakMessage({ data: {} });

    expect(callback).not.toHaveBeenCalled();
  });

  it('posts a close request to the iframe when the close icon is clicked', () => {
    transak = new Transak({ widgetUrl });
    transak.init();

    const iframe = document.getElementById('transakIframe') as HTMLIFrameElement;
    const postMessage = vi.spyOn(iframe.contentWindow!, 'postMessage');

    document.getElementById('transakCloseIcon')?.dispatchEvent(new MouseEvent('click'));

    expect(postMessage).toHaveBeenCalledWith({ event_id: Events.TRANSAK_WIDGET_CLOSE_REQUEST }, '*');
  });

  it('removes the modal and stops emitting events on close', () => {
    const callback = vi.fn();

    transak = new Transak({ widgetUrl });
    Transak.on(Events.TRANSAK_WIDGET_CLOSE, callback);
    transak.init();
    transak.close();

    postTransakMessage({ event_id: Events.TRANSAK_WIDGET_CLOSE });

    expect(document.getElementById('transakRoot')).toBeNull();
    expect(document.querySelector('style')).toBeNull();
    expect(callback).not.toHaveBeenCalled();
  });

  it('removes the iframe and style on cleanup and renders again on init', () => {
    const container = document.createElement('div');

    container.id = 'transakContainer';
    document.body.appendChild(container);
    transak = new Transak({ widgetUrl, containerId: 'transakContainer' });
    transak.init();
    transak.cleanup();

    expect(document.getElementById('transakIframe')).toBeNull();
    expect(document.querySelector('style')).toBeNull();

    transak.init();

    expect(document.getElementById('transakIframe')?.parentElement).toBe(container);
  });

  it('does nothing on close before init', () => {
    transak = new Transak({ widgetUrl });

    expect(() => transak?.close()).not.toThrow();
    expect(() => transak?.cleanup()).not.toThrow();
  });
});
