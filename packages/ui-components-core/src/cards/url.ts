import type { CardEnvironment } from './types';

const CARD_BASE_URL_BY_ENVIRONMENT: Record<CardEnvironment, string> = {
  LOCAL: 'https://card-local.transak.com:5015',
  DEVELOPMENT: 'https://card-dev.transak.com',
  STAGING: 'https://card-stg.transak.com',
  PRODUCTION: 'https://card.transak.com',
};

export type BuildCardUrlInput = {
  sessionId: string;
  environment: CardEnvironment;
};

export const buildCardUrl = ({ sessionId, environment }: BuildCardUrlInput): string => {
  if (typeof sessionId !== 'string' || sessionId.length === 0) {
    throw new Error('sessionId must be a non-empty string');
  }

  const baseUrl = CARD_BASE_URL_BY_ENVIRONMENT[environment];

  if (typeof baseUrl !== 'string') {
    throw new Error(`Invalid environment: "${String(environment)}". Expected "LOCAL", "DEVELOPMENT", "STAGING", or "PRODUCTION".`);
  }

  const url = new URL(baseUrl);

  url.searchParams.set('sessionId', sessionId);

  return url.toString();
};
