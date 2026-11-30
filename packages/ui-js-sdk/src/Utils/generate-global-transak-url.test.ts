import { describe, expect, it, vi } from 'vitest';
import packageJson from 'package.json';
import type { TransakConfig } from 'Types/sdk-config.types';
import * as validateUrlModule from './validate-url';
import { generateGlobalTransakUrl } from './generate-global-transak-url';

describe('generateGlobalTransakUrl', () => {
  it('appends the SDK name and version to the widget URL', () => {
    const url = new URL(generateGlobalTransakUrl({ widgetUrl: 'https://global.transak.com?apiKey=key' }));

    expect(url.origin).toBe('https://global.transak.com');
    expect(url.searchParams.get('apiKey')).toBe('key');
    expect(url.searchParams.get('sdkName')).toBe(packageJson.name);
    expect(url.searchParams.get('sdkVersion')).toBe(packageJson.version);
  });

  it('throws when the widget URL is invalid', () => {
    expect(() => generateGlobalTransakUrl({ widgetUrl: 'invalid' })).toThrow('widgetUrl is required and must be a valid URL');
  });

  it('throws when the config is missing', () => {
    expect(() => generateGlobalTransakUrl(undefined as unknown as TransakConfig)).toThrow('widgetUrl is required and must be a valid URL');
  });

  it('validates the generated URL', () => {
    const validateURL = vi.spyOn(validateUrlModule, 'validateURL');

    generateGlobalTransakUrl({ widgetUrl: 'https://global.transak.com' });

    expect(validateURL).toHaveBeenCalledWith(expect.stringContaining('https://global.transak.com'));
  });
});
