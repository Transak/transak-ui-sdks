export type ApplePayEnvironment = 'LOCAL' | 'DEVELOPMENT' | 'STAGING' | 'PRODUCTION';

export type ApplePayError = {
  code: string;
  message?: string;
};

export type ApplePaySuccessPayload = {
  requestId: string;
};

export type ApplePayCallbacks = {
  onReady?: () => void;
  onClick?: () => void;
  onSuccess?: (payload: ApplePaySuccessPayload) => void;
  onError?: (error: ApplePayError) => void;
};

export type ApplePayOptions = ApplePayCallbacks & {
  sessionId: string;
  environment: ApplePayEnvironment;
};
