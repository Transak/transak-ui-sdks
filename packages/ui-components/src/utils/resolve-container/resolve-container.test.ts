import { describe, it, expect } from 'vitest';

import { resolveContainer } from './resolve-container';

describe('resolveContainer', () => {
  it('finds an element by id', () => {
    const element = document.createElement('div');

    element.id = 'container';
    document.body.appendChild(element);

    expect(resolveContainer('container')).toBe(element);

    element.remove();
  });

  it('returns null when no element has the id', () => {
    expect(resolveContainer('missing')).toBeNull();
  });

  it('returns the element when given one', () => {
    const element = document.createElement('div');

    expect(resolveContainer(element)).toBe(element);
  });
});
