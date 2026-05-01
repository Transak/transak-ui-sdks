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

const REGISTRY = new Map<string, (event: WebViewMessageEvent) => void>();

export const fireWebViewMessage = (testId: string, data: string) => {
  const handler = REGISTRY.get(testId);

  if (handler) handler({ nativeEvent: { data } });
};

export const webviewTestIds = () => Array.from(REGISTRY.keys());

export function WebView({ source, onMessage, testID, children }: WebViewProps) {
  const testId = testID ?? 'transak-webview';

  if (onMessage) {
    REGISTRY.set(testId, onMessage);
  } else {
    REGISTRY.delete(testId);
  }

  return (
    <div
      data-testid={testId}
      data-src={source?.uri ?? ''}
    >
      {children}
    </div>
  );
}
