export type SdkErrorCode = 'INVALID_OPTIONS' | 'IFRAME_LOAD_FAILED' | 'INVALID_STATE';

export type SdkError = {
  code: SdkErrorCode;
  message?: string;
};

export const SDK_ERROR_MESSAGE = {
  CONTAINER_NOT_FOUND: 'Container not found',
  ALREADY_MOUNTED: 'Already mounted',
} as const;

export const errorMessageOf = (error: unknown): string | undefined => (error instanceof Error ? error.message : undefined);

export const toSdkError = (code: SdkErrorCode, message?: string): SdkError => (message === undefined ? { code } : { code, message });
