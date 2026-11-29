import { describe, expect, it } from 'vitest';
import { categories } from './App';

describe('QUIZMANAGER quiz catalog', () => {
  it('contains exactly eight categories', () => {
    expect(categories).toHaveLength(8);
  });
  it('provides unique category names', () => {
    expect(new Set(categories.map(category => category[0])).size).toBe(8);
  });
});
