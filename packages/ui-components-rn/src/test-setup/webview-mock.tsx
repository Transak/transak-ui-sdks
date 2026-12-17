import { forwardRef, useEffect, useImperativeHandle } from 'react';
import type { ReactNode } from 'react';

type WebViewMessageEvent = {
  nativeEvent: { data: string };
};

type WebViewOpenWindowEvent = {
  nativeEvent: { targetUrl: string };
};

type WebViewProps = {
  source?: { uri?: string };
  onMessage?: (event: WebViewMessageEvent) => void;
  onOpenWindow?: (event: WebViewOpenWindowEvent) => void;
  testID?: string;
  children?: ReactNode;
};

type WebViewHandle = {
  postMessage: (data: string) => void;
};

const REGISTRY = new Map<string, (event: WebViewMessageEvent) => void>();
const OPEN_WINDOW_REGISTRY = new Map<string, (event: WebViewOpenWindowEvent) => void>();
const POSTED_MESSAGES = new Map<string, string[]>();
const RENDERED_PROPS = new Map<string, WebViewProps>();

export const fireWebViewMessage = (testId: string, data: string) => {
  const handler = REGISTRY.get(testId);

  if (handler) handler({ nativeEvent: { data } });
};

export const fireWebViewOpenWindow = (testId: string, targetUrl: string) => {
  const handler = OPEN_WINDOW_REGISTRY.get(testId);

  if (handler) handler({ nativeEvent: { targetUrl } });
};

export const webviewTestIds = () => Array.from(REGISTRY.keys());
export const getWebViewPostedMessages = (testId: string) => POSTED_MESSAGES.get(testId) ?? [];
export const getWebViewProps = (testId: string) => RENDERED_PROPS.get(testId);

export const WebView = forwardRef<WebViewHandle, WebViewProps>((props, ref) => {
  const { source, onMessage, onOpenWindow, testID, children } = props;
  const testId = testID ?? 'transak-webview';

  RENDERED_PROPS.set(testId, props);

  useEffect(() => {
    if (onMessage) {
      REGISTRY.set(testId, onMessage);
    } else {
      REGISTRY.delete(testId);
    }

    if (onOpenWindow) {
      OPEN_WINDOW_REGISTRY.set(testId, onOpenWindow);
    } else {
      OPEN_WINDOW_REGISTRY.delete(testId);
    }

    return () => {
      REGISTRY.delete(testId);
      OPEN_WINDOW_REGISTRY.delete(testId);
      POSTED_MESSAGES.delete(testId);
      RENDERED_PROPS.delete(testId);
    };
  }, [onMessage, onOpenWindow, testId]);

  useImperativeHandle(
    ref,
    () => ({
      postMessage: (data: string) => {
        const messages = POSTED_MESSAGES.get(testId) ?? [];

        messages.push(data);
        POSTED_MESSAGES.set(testId, messages);
      },
    }),
    [testId],
  );

  return (
    <div
      data-testid={testId}
      data-src={source?.uri ?? ''}
    >
      {children}
    </div>
  );
});

WebView.displayName = 'WebView';
