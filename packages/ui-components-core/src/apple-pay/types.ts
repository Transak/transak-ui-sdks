export type ApplePaySession = {
  uiModuleUrl: string;
};

export type ApplePayErrorCode =
  | "INVALID_OPTIONS"
  | "INVALID_STATE"
  | "IFRAME_LOAD_FAILED"
  | "ORIGIN_MISMATCH"
  | "MERCHANT_VALIDATION_FAILED"
  | "CAPTURE_FAILED"
  | "SESSION_EXPIRED"
  | "CONFIG_LOAD_FAILED";

export type ApplePayError = {
  code: ApplePayErrorCode;
  message: string;
};

export type ApplePayCapturedPayload = {
  requestId: string;
};

export type ApplePayCallbacks = {
  onReady?: () => void;
  onPaymentCaptured?: (payload: ApplePayCapturedPayload) => void;
  onClose?: () => void;
  onError?: (error: ApplePayError) => void;
};

export type ApplePayOptions = ApplePayCallbacks & {
  session: ApplePaySession;
};
