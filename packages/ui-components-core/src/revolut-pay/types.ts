export type RevolutPayEnvironment = 'LOCAL' | 'DEVELOPMENT' | 'STAGING' | 'PRODUCTION';

export type RevolutPayError = {
  code: string;
  message?: string;
};

export type RevolutPaySuccessPayload = {
  requestId: string;
};

export type RevolutPayCallbacks = {
  onReady?: () => void;
  onClick?: () => void;
  onSuccess?: (payload: RevolutPaySuccessPayload) => void;
  onError?: (error: RevolutPayError) => void;
};

export type RevolutPayOptions = RevolutPayCallbacks & {
  sessionId: string;
  environment: RevolutPayEnvironment;
  paymentToken?: string;
};
