export type RevolutPayEnvironment = 'LOCAL' | 'DEVELOPMENT' | 'STAGING' | 'PRODUCTION';

export const REVOLUT_PAY_ERROR_CODE = {
  PAYMENT_CANCELLED: 'PAYMENT_CANCELLED',
  PAYMENT_AUTHENTICATION_CANCELLED: 'PAYMENT_AUTHENTICATION_CANCELLED',
  PAYMENT_AUTHENTICATION_REJECTED: 'PAYMENT_AUTHENTICATION_REJECTED',
  PAYMENT_BALANCE_INSUFFICIENT: 'PAYMENT_BALANCE_INSUFFICIENT',
  PAYMENT_ACCOUNT_LIMIT_EXCEEDED: 'PAYMENT_ACCOUNT_LIMIT_EXCEEDED',
  PAYMENT_RESTRICTED: 'PAYMENT_RESTRICTED',
  PAYMENT_AMOUNT_INVALID: 'PAYMENT_AMOUNT_INVALID',
  PAYMENT_NAME_MISMATCH: 'PAYMENT_NAME_MISMATCH',
  PAYMENT_DATE_OF_BIRTH_MISMATCH: 'PAYMENT_DATE_OF_BIRTH_MISMATCH',
  PAYMENT_REJECTED: 'PAYMENT_REJECTED',
  PAYMENT_DECLINED: 'PAYMENT_DECLINED',
  CONFIG_LOAD_FAILED: 'CONFIG_LOAD_FAILED',
  PAYMENT_CAPTURE_FAILED: 'PAYMENT_CAPTURE_FAILED',
  INVALID_OPTIONS: 'INVALID_OPTIONS',
  INVALID_STATE: 'INVALID_STATE',
  IFRAME_LOAD_FAILED: 'IFRAME_LOAD_FAILED',
  REVOLUT_PAY_LINK_OPEN_FAILED: 'REVOLUT_PAY_LINK_OPEN_FAILED',
} as const;

export type RevolutPayErrorCode = (typeof REVOLUT_PAY_ERROR_CODE)[keyof typeof REVOLUT_PAY_ERROR_CODE];

export type RevolutPayError = {
  code: RevolutPayErrorCode | (string & {});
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
