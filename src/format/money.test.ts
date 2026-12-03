import { describe, expect, it } from 'vitest';
import { formatAmount } from './money';

describe('amounts (Done when 3)', () => {
  it.each([
    [0, '€ 0,00'],
    [5, '€ 0,05'],
    [1250, '€ 12,50'],
    [123456, '€ 1.234,56'],
    [123456789, '€ 1.234.567,89'],
    [-1250, '-€ 12,50'],
  ])('%i cents shows as %s', (cents, shown) => {
    expect(formatAmount(cents)).toBe(shown);
  });

  it('refuses amounts that are not whole cents', () => {
    expect(() => formatAmount(12.5)).toThrow();
  });
});
