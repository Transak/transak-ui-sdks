import type { ApplePayEnvironment } from './types';

const APPLE_PAY_BASE_URL_BY_ENVIRONMENT: Record<ApplePayEnvironment, string> = {
  LOCAL: 'https://apple-pay-local.transak.com:5015',
  DEVELOPMENT: 'https://apple-pay-dev.transak.com',
  STAGING: 'https://apple-pay-stg.transak.com',
  PRODUCTION: 'https://apple-pay.transak.com',
};

export type BuildApplePayUrlInput = {
  sessionId: string;
  environment: ApplePayEnvironment;
};

export const buildApplePayUrl = ({ sessionId, environment }: BuildApplePayUrlInput): string => {
  if (typeof sessionId !== 'string' || sessionId.length === 0) {
    throw new Error('sessionId must be a non-empty string');
  }

  const baseUrl = APPLE_PAY_BASE_URL_BY_ENVIRONMENT[environment];

  if (typeof baseUrl !== 'string') {
    throw new Error(`Invalid environment: "${String(environment)}". Expected "LOCAL", "DEVELOPMENT", "STAGING", or "PRODUCTION".`);
  }

  const url = new URL(baseUrl);

  url.searchParams.set('sessionId', sessionId);

  return url.toString();
};
