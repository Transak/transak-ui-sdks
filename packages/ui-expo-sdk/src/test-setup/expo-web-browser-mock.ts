import { vi } from 'vitest';

export const openBrowserAsync = vi.fn(() => Promise.resolve({ type: 'opened' }));

export const openAuthSessionAsync = vi.fn(() => Promise.resolve({ type: 'success' }));
