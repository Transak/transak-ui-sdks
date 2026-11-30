export type GooglePayEnvironment = 'LOCAL' | 'DEVELOPMENT' | 'STAGING' | 'PRODUCTION';

export type GooglePayError = {
  code: string;
  message?: string;
};

export type GooglePaySuccessPayload = {
  requestId: string;
};

export type GooglePayCallbacks = {
  onReady?: () => void;
  onClick?: () => void;
  onSuccess?: (payload: GooglePaySuccessPayload) => void;
  onError?: (error: GooglePayError) => void;
};

export type GooglePayOptions = GooglePayCallbacks & {
  sessionId: string;
  environment: GooglePayEnvironment;
};
