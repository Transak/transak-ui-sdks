export const resolveContainer = (container: string | HTMLElement): HTMLElement | null =>
  typeof container === 'string' ? document.getElementById(container) : container;
