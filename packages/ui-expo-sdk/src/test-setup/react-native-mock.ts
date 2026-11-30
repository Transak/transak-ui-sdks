import { vi } from 'vitest';

export const Alert = { alert: vi.fn() };

export const Linking = { openURL: vi.fn(() => Promise.resolve()) };
