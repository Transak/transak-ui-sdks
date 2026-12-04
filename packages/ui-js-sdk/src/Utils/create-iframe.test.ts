import { describe, expect, it } from 'vitest';
import { createIframe } from './create-iframe';

describe('createIframe', () => {
  it('creates the Transak iframe with camera, microphone, payment and motion sensor permissions', () => {
    const iframe = createIframe('https://global.transak.com/');

    expect(iframe.tagName).toBe('IFRAME');
    expect(iframe.id).toBe('transakIframe');
    expect(iframe.allow).toBe('camera;microphone;payment;accelerometer;gyroscope;magnetometer');
    expect(iframe.src).toBe('https://global.transak.com/');
  });
});
