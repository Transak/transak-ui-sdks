export type ApplePaySession = {
  uiModuleUrl: string;
};

export type ApplePayError = {
  code: string;
};

export type ApplePayCapturedPayload = {
  requestId: string;
};

export type ApplePayCallbacks = {
  onReady?: () => void;
  onPaymentCaptured?: (payload: ApplePayCapturedPayload) => void;
  onError?: (error: ApplePayError) => void;
};

export type ApplePayOptions = ApplePayCallbacks & {
  session: ApplePaySession;
};
