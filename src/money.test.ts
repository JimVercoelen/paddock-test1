import { describe, expect, it } from 'vitest';
import { formatMoney } from './money';

// Requirement 8: money shows in euro with two decimals.
describe('formatMoney', () => {
  it.each([
    [0, '€0.00'],
    [5, '€0.05'],
    [333, '€3.33'],
    [1000, '€10.00'],
    [79310, '€793.10'],
    [123456789, '€1234567.89'],
  ])('shows %i cents as %s', (cents, text) => {
    expect(formatMoney(cents)).toBe(text);
  });

  it('shows the euro sign by default and for a euro trip', () => {
    expect(formatMoney(250)).toBe('€2.50');
    expect(formatMoney(250, 'EUR')).toBe('€2.50');
  });

  it('puts a minus before the sign for negative amounts', () => {
    expect(formatMoney(-334)).toBe('−€3.34');
  });

  it('rounds a stray fraction of a cent instead of showing it', () => {
    expect(formatMoney(333.4)).toBe('€3.33');
  });
});
