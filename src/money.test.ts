import { describe, expect, it } from 'vitest';
import { formatEuro } from './money';

describe('formatEuro', () => {
  it('shows cents as euro with two decimals', () => {
    expect(formatEuro(8020)).toBe('€80.20');
    expect(formatEuro(4200)).toBe('€42.00');
    expect(formatEuro(5)).toBe('€0.05');
    expect(formatEuro(0)).toBe('€0.00');
  });

  it('groups thousands', () => {
    expect(formatEuro(123450)).toBe('€1,234.50');
    expect(formatEuro(100000000)).toBe('€1,000,000.00');
  });

  it('shows a minus sign before the euro sign', () => {
    expect(formatEuro(-4200)).toBe('-€42.00');
    expect(formatEuro(-1)).toBe('-€0.01');
  });

  it('never shows rounding noise from decimal sums', () => {
    // 0.1 + 0.2 euro kept as cents stays exact.
    expect(formatEuro(10 + 20)).toBe('€0.30');
    expect(formatEuro(333)).toBe('€3.33');
  });

  it('refuses amounts that are not whole cents', () => {
    expect(() => formatEuro(80.2)).toThrow(RangeError);
    expect(() => formatEuro(Number.NaN)).toThrow(RangeError);
    expect(() => formatEuro(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});
