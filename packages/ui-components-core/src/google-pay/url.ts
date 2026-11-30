import type { GooglePayEnvironment } from './types';

const GOOGLE_PAY_BASE_URL_BY_ENVIRONMENT: Record<GooglePayEnvironment, string> = {
  LOCAL: 'https://google-pay-local.transak.com:5025',
  DEVELOPMENT: 'https://google-pay-dev.transak.com',
  STAGING: 'https://google-pay-stg.transak.com',
  PRODUCTION: 'https://google-pay.transak.com',
};

export type BuildGooglePayUrlInput = {
  sessionId: string;
  environment: GooglePayEnvironment;
};

export const buildGooglePayUrl = ({ sessionId, environment }: BuildGooglePayUrlInput): string => {
  if (typeof sessionId !== 'string' || sessionId.length === 0) {
    throw new Error('sessionId must be a non-empty string');
  }

  const baseUrl = GOOGLE_PAY_BASE_URL_BY_ENVIRONMENT[environment];

  if (typeof baseUrl !== 'string') {
    throw new Error(`Invalid environment: "${String(environment)}". Expected "LOCAL", "DEVELOPMENT", "STAGING", or "PRODUCTION".`);
  }

  const url = new URL(baseUrl);

  url.searchParams.set('sessionId', sessionId);

  return url.toString();
};
