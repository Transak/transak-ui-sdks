export type CardEnvironment = 'LOCAL' | 'DEVELOPMENT' | 'STAGING' | 'PRODUCTION';

export type CardErrorCode = 'CONFIG_LOAD_FAILED' | 'PAYMENT_CAPTURE_FAILED' | 'INVALID_OPTIONS' | 'IFRAME_LOAD_FAILED' | 'INVALID_STATE';

export type CardError = {
  code: string;
  message?: string;
};

export type CardSuccessPayload = {
  requestId: string;
};

export type CardStateErrorCode = 'CARD_INVALID' | 'BIN_BLOCKED';

export type CardChangePayload = {
  isValid: boolean;
  errorCode?: CardStateErrorCode;
};

export type CardCallbacks = {
  onReady?: () => void;
  onChange?: (payload: CardChangePayload) => void;
  onSuccess?: (payload: CardSuccessPayload) => void;
  onError?: (error: CardError) => void;
};

export type CardOptions = CardCallbacks & {
  sessionId: string;
  environment: CardEnvironment;
};
