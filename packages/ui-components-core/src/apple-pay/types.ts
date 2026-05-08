export type ApplePayEnvironment = 'sandbox' | 'production';

export type ApplePayError = {
  code: string;
};

export type ApplePaySuccessPayload = {
  requestId: string;
};

export type ApplePayCallbacks = {
  onReady?: () => void;
  onSuccess?: (payload: ApplePaySuccessPayload) => void;
  onError?: (error: ApplePayError) => void;
};

export type ApplePayOptions = ApplePayCallbacks & {
  sessionId: string;
  environment: ApplePayEnvironment;
};
