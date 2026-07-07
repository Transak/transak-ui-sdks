import type { AchPullEnvironment } from './types';

const ACH_PULL_BASE_URL_BY_ENVIRONMENT: Record<AchPullEnvironment, string> = {
  LOCAL: 'https://ach-pull-local.transak.com:5030',
  DEVELOPMENT: 'https://ach-pull-dev.transak.com',
  STAGING: 'https://ach-pull-stg.transak.com',
  PRODUCTION: 'https://ach-pull.transak.com',
};

export type BuildAchPullUrlInput = {
  sessionId: string;
  environment: AchPullEnvironment;
};

export const buildAchPullUrl = ({ sessionId, environment }: BuildAchPullUrlInput): string => {
  if (typeof sessionId !== 'string' || sessionId.length === 0) {
    throw new Error('sessionId must be a non-empty string');
  }

  const baseUrl = ACH_PULL_BASE_URL_BY_ENVIRONMENT[environment];

  if (typeof baseUrl !== 'string') {
    throw new Error(`Invalid environment: "${String(environment)}". Expected "LOCAL", "DEVELOPMENT", "STAGING", or "PRODUCTION".`);
  }

  const url = new URL(baseUrl);

  url.searchParams.set('sessionId', sessionId);

  return url.toString();
};
