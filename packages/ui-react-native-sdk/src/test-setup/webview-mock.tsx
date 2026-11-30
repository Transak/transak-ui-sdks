import { forwardRef, useImperativeHandle } from 'react';

type WebViewMockProps = Record<string, unknown>;

type WebViewHandle = { postMessage: (data: string) => void };

const renders: WebViewMockProps[] = [];

export const getLastWebViewProps = () => renders[renders.length - 1];

export const resetWebViewMock = () => {
  renders.length = 0;
};

export const WebView = forwardRef<WebViewHandle, WebViewMockProps>((props, ref) => {
  const { source } = props as { source?: { uri?: string } };

  renders.push(props);

  useImperativeHandle(ref, () => ({ postMessage: () => undefined }), []);

  return (
    <div
      data-testid="transak-webview"
      data-src={source?.uri ?? ''}
    />
  );
});

WebView.displayName = 'WebView';
