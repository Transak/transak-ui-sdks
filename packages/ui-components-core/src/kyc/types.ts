export type KycEnvironment = 'LOCAL' | 'DEVELOPMENT' | 'STAGING' | 'PRODUCTION';

export type KycErrorCode =
  | 'CONFIG_LOAD_FAILED'
  | 'STEP_SUBMIT_FAILED'
  | 'FILE_UPLOAD_FAILED'
  | 'KYC_PROVIDER_UNAVAILABLE'
  | 'INVALID_OPTIONS'
  | 'IFRAME_LOAD_FAILED'
  | 'INVALID_STATE';

export type KycError = {
  code: string;
  message?: string;
};

export type KycStatus = 'SUBMITTED' | 'APPROVED';

export type KycSuccessPayload = {
  kycStatus: KycStatus;
};

export type KycFlowState = {
  formId: string;
  step: number;
  totalSteps: number;
  canGoBack: boolean;
  canGoNext: boolean;
  isSubmitting: boolean;
  primaryCtaLabel?: string;
  hideNativeCta?: boolean;
  heading?: string;
};

export type KycCallbacks = {
  onReady?: () => void;
  onStateChange?: (state: KycFlowState) => void;
  onSuccess?: (payload: KycSuccessPayload) => void;
  onError?: (error: KycError) => void;
};

export type KycOptions = KycCallbacks & {
  sessionId: string;
  environment: KycEnvironment;
};
