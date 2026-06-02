import { forwardRef, useEffect, useImperativeHandle } from 'react';
import type { ReactNode } from 'react';

type WebViewMessageEvent = {
  nativeEvent: { data: string };
};

type WebViewProps = {
  source?: { uri?: string };
  onMessage?: (event: WebViewMessageEvent) => void;
  testID?: string;
  children?: ReactNode;
};

type WebViewHandle = {
  postMessage: (data: string) => void;
};

const REGISTRY = new Map<string, (event: WebViewMessageEvent) => void>();
const POSTED_MESSAGES = new Map<string, string[]>();

export const fireWebViewMessage = (testId: string, data: string) => {
  const handler = REGISTRY.get(testId);

  if (handler) handler({ nativeEvent: { data } });
};

export const webviewTestIds = () => Array.from(REGISTRY.keys());
export const getWebViewPostedMessages = (testId: string) => POSTED_MESSAGES.get(testId) ?? [];

export const WebView = forwardRef<WebViewHandle, WebViewProps>(function WebView({ source, onMessage, testID, children }, ref) {
  const testId = testID ?? 'transak-webview';

  useEffect(() => {
    if (onMessage) {
      REGISTRY.set(testId, onMessage);
    } else {
      REGISTRY.delete(testId);
    }

    return () => {
      REGISTRY.delete(testId);
      POSTED_MESSAGES.delete(testId);
    };
  }, [onMessage, testId]);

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
