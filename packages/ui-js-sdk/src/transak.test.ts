import { afterEach, describe, expect, it, vi } from 'vitest';
import { Events } from 'Constants/events';
import { Transak } from './transak';

const widgetUrl = 'https://global.transak.com';

function focusTrigger() {
  const trigger = document.createElement('button');

  document.body.appendChild(trigger);
  trigger.focus();

  return trigger;
}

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

  it('throws when another initialized instance exists', () => {
    transak = new Transak({ widgetUrl });
    transak.init();

    expect(() => new Transak({ widgetUrl })).toThrow('[Transak SDK] => A Transak widget is already open. Close it before opening another.');
    expect(document.querySelectorAll('#transakIframe')).toHaveLength(1);
  });

  it('throws when another uninitialized instance exists', () => {
    transak = new Transak({ widgetUrl });

    expect(() => new Transak({ widgetUrl })).toThrow('[Transak SDK] => A Transak widget is already open. Close it before opening another.');
  });

  it('creates an instance after the live one closes', () => {
    const firstTransak = new Transak({ widgetUrl });

    firstTransak.init();
    firstTransak.close();

    expect(() => {
      transak = new Transak({ widgetUrl });
    }).not.toThrow();
  });

  it('creates an instance after the live one is cleaned up', () => {
    const firstTransak = new Transak({ widgetUrl });

    firstTransak.init();
    firstTransak.cleanup();

    expect(() => {
      transak = new Transak({ widgetUrl });
    }).not.toThrow();
  });

  it('keeps the slot of the live instance when a closed instance closes again', () => {
    const closedTransak = new Transak({ widgetUrl });

    closedTransak.close();
    transak = new Transak({ widgetUrl });
    closedTransak.close();
    closedTransak.cleanup();

    expect(() => new Transak({ widgetUrl })).toThrow('[Transak SDK] => A Transak widget is already open. Close it before opening another.');
  });

  it('throws on a new instance after the live one is cleaned up and initialized again', () => {
    transak = new Transak({ widgetUrl });
    transak.init();
    transak.cleanup();
    transak.init();

    expect(() => new Transak({ widgetUrl })).toThrow('[Transak SDK] => A Transak widget is already open. Close it before opening another.');
  });

  it('throws on init while another instance holds the slot', () => {
    const cleanedTransak = new Transak({ widgetUrl });

    cleanedTransak.init();
    cleanedTransak.cleanup();
    transak = new Transak({ widgetUrl });
    transak.init();

    expect(() => cleanedTransak.init()).toThrow('[Transak SDK] => A Transak widget is already open. Close it before opening another.');
    expect(document.querySelectorAll('#transakIframe')).toHaveLength(1);
  });

  it('frees the slot when mounting fails', () => {
    const failedTransak = new Transak({ widgetUrl, containerId: 'transakContainer' });

    expect(() => failedTransak.init()).toThrow('[Transak SDK] => Please enter a valid containerId');

    const container = document.createElement('div');

    container.id = 'transakContainer';
    document.body.appendChild(container);
    transak = new Transak({ widgetUrl, containerId: 'transakContainer' });
    transak.init();

    expect(document.getElementById('transakIframe')?.parentElement).toBe(container);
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

  it('posts a close request to the iframe when the close button is clicked', () => {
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

  it('moves focus to the close button on init and back to the trigger on close', () => {
    const trigger = focusTrigger();

    transak = new Transak({ widgetUrl });
    transak.init();

    expect(document.getElementById('transakCloseIcon')).toHaveFocus();

    transak.close();

    expect(trigger).toHaveFocus();
  });

  it('moves focus back to the trigger on cleanup', () => {
    const trigger = focusTrigger();

    transak = new Transak({ widgetUrl });
    transak.init();
    transak.cleanup();

    expect(trigger).toHaveFocus();
  });

  it('closes without throwing when the trigger was removed', () => {
    const trigger = focusTrigger();

    transak = new Transak({ widgetUrl });
    transak.init();
    trigger.remove();

    expect(() => transak?.close()).not.toThrow();
    expect(trigger).not.toHaveFocus();
  });

  it('leaves focus on the page in the custom container', () => {
    const trigger = focusTrigger();
    const container = document.createElement('div');

    container.id = 'transakContainer';
    document.body.appendChild(container);
    transak = new Transak({ widgetUrl, containerId: 'transakContainer' });
    transak.init();

    expect(trigger).toHaveFocus();

    transak.close();

    expect(trigger).toHaveFocus();
  });

  it('does nothing on close before init', () => {
    transak = new Transak({ widgetUrl });

    expect(() => transak?.close()).not.toThrow();
    expect(() => transak?.cleanup()).not.toThrow();
  });
});
