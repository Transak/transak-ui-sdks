export type AchPullEnvironment = 'LOCAL' | 'DEVELOPMENT' | 'STAGING' | 'PRODUCTION';

export type AchPullErrorCode = 'CONFIG_LOAD_FAILED' | 'BANK_LINKING_FAILED' | 'INVALID_OPTIONS' | 'IFRAME_LOAD_FAILED' | 'INVALID_STATE';

export type AchPullError = {
  code: string;
};

export type AchPullSuccessPayload = {
  requestId: string;
};

export type AchPullCallbacks = {
  onReady?: () => void;
  onSuccess?: (payload: AchPullSuccessPayload) => void;
  onError?: (error: AchPullError) => void;
  onClose?: () => void;
};

export type AchPullOptions = AchPullCallbacks & {
  sessionId: string;
  environment: AchPullEnvironment;
};
