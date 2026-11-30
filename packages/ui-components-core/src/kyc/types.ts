export type KycEnvironment = 'LOCAL' | 'DEVELOPMENT' | 'STAGING' | 'PRODUCTION';

export type KycErrorCode =
  | 'CONFIG_LOAD_FAILED'
  | 'STEP_SUBMIT_FAILED'
  | 'CAMERA_PERMISSION_DENIED'
  | 'FILE_UPLOAD_FAILED'
  | 'KYC_PROVIDER_UNAVAILABLE'
  | 'INVALID_OPTIONS'
  | 'IFRAME_LOAD_FAILED'
  | 'INVALID_STATE'
  | 'USER_BLOCKED';

export type KycError = {
  code: string;
  message?: string;
};

export type KycStatus = 'SUBMITTED' | 'APPROVED';

export type KycSubmittedPayload = {
  kycStatus: KycStatus;
};

export type KycFlowState = {
  canGoBack: boolean;
  canGoNext: boolean;
  isSubmitting: boolean;
  name: string;
  ctaText: string | null;
};

export type KycCallbacks = {
  onReady?: () => void;
  onStateChange?: (state: KycFlowState) => void;
  onSubmitted?: (payload: KycSubmittedPayload) => void;
  onError?: (error: KycError) => void;
  onDismiss?: () => void;
};

export type KycOptions = KycCallbacks & {
  sessionId: string;
  environment: KycEnvironment;
};
