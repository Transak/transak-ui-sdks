import type { RevolutPayEnvironment } from './types';

const REVOLUT_PAY_BASE_URL_BY_ENVIRONMENT: Record<RevolutPayEnvironment, string> = {
  LOCAL: 'https://revolut-pay-local.transak.com:5030',
  DEVELOPMENT: 'https://revolut-pay-dev.transak.com',
  STAGING: 'https://revolut-pay-stg.transak.com',
  PRODUCTION: 'https://revolut-pay.transak.com',
};

export type BuildRevolutPayUrlInput = {
  sessionId: string;
  environment: RevolutPayEnvironment;
  paymentToken?: string;
  sdkName?: string;
};

export const buildRevolutPayUrl = ({ sessionId, environment, paymentToken, sdkName }: BuildRevolutPayUrlInput): string => {
  if (typeof sessionId !== 'string' || sessionId.length === 0) {
    throw new Error('sessionId must be a non-empty string');
  }

  const baseUrl = REVOLUT_PAY_BASE_URL_BY_ENVIRONMENT[environment];

  if (typeof baseUrl !== 'string') {
    throw new Error(`Invalid environment: "${String(environment)}". Expected "LOCAL", "DEVELOPMENT", "STAGING", or "PRODUCTION".`);
  }

  const url = new URL(baseUrl);

  url.searchParams.set('sessionId', sessionId);

  if (paymentToken) {
    url.searchParams.set('paymentToken', paymentToken);
  }

  if (sdkName) {
    url.searchParams.set('sdkName', sdkName);
  }

  return url.toString();
};
