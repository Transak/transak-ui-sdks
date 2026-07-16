import { vi } from 'vitest';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const openBrowserAsync = vi.fn((_url: string): Promise<{ type: string }> => Promise.resolve({ type: 'opened' }));
export const dismissBrowser = vi.fn((): void => {});
