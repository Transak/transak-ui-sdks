import { vi } from 'vitest';

export const openAuthSessionAsync = vi.fn(
  (_url: string, redirectUrl?: string | null): Promise<{ type: string; url?: string }> =>
    Promise.resolve({ type: 'success', url: redirectUrl ?? '' }),
);

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const openBrowserAsync = vi.fn((_url: string): Promise<{ type: string }> => Promise.resolve({ type: 'opened' }));
