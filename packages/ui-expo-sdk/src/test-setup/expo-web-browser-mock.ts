import { vi } from 'vitest';

export const openBrowserAsync = vi.fn(() => Promise.resolve({ type: 'opened' }));
