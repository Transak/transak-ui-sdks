export type ApplePaySession = {
  url: string;
};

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
  session: ApplePaySession;
};
