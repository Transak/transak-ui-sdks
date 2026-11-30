import { describe, expect, it } from 'vitest';
import { Events } from 'Constants/events';
import * as sdk from './index';
import { TransakWebView } from './TransakWebView';

describe('index', () => {
  it('exports TransakWebView and Events', () => {
    expect(sdk.TransakWebView).toBe(TransakWebView);
    expect(sdk.Events).toBe(Events);
  });
});
