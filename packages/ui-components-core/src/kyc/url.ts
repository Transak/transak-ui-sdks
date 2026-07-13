import type { KycEnvironment } from './types';

const KYC_BASE_URL_BY_ENVIRONMENT: Record<KycEnvironment, string> = {
  LOCAL: 'https://kyc-local.transak.com:5040',
  DEVELOPMENT: 'https://kyc-dev.transak.com',
  STAGING: 'https://kyc-stg.transak.com',
  PRODUCTION: 'https://kyc.transak.com',
};

export type BuildKycUrlInput = {
  sessionId: string;
  environment: KycEnvironment;
};

export const buildKycUrl = ({ sessionId, environment }: BuildKycUrlInput): string => {
  if (typeof sessionId !== 'string' || sessionId.length === 0) {
    throw new Error('sessionId must be a non-empty string');
  }

  const baseUrl = KYC_BASE_URL_BY_ENVIRONMENT[environment];

  if (typeof baseUrl !== 'string') {
    throw new Error(`Invalid environment: "${String(environment)}". Expected "LOCAL", "DEVELOPMENT", "STAGING", or "PRODUCTION".`);
  }

  const url = new URL(baseUrl);

  url.searchParams.set('sessionId', sessionId);

  return url.toString();
};
