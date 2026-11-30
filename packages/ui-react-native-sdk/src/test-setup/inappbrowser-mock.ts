import { vi } from 'vitest';

export const InAppBrowser = {
  isAvailable: vi.fn(() => Promise.resolve(true)),
  open: vi.fn(() => Promise.resolve({ type: 'success' })),
  openAuth: vi.fn(() => Promise.resolve({ type: 'success' })),
};
