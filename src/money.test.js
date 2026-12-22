import { expect, test } from 'vitest';
import { formatAmount, formatBalance, formatEuros, isAmount, parseAmount } from './money.js';

test.each([
  ['12.50', 1250],
  ['12,50', 1250],
  ['12,5', 1250],
  ['12', 1200],
  ['12.', 1200],
  ['.05', 5],
  ['0.01', 1],
  [' € 45.00 ', 4500],
  ['19.99', 1999],
  ['999999.99', 99999999],
])('reads %s', (text, cents) => {
  expect(parseAmount(text)).toEqual({ cents });
});

test.each([
  ['', 'Type the amount, like 12.50.'],
  ['twelve', 'Type the amount, like 12.50.'],
  ['.', 'Type the amount, like 12.50.'],
  ['1.234,50', 'Type the amount, like 12.50.'],
  ['1e3', 'Type the amount, like 12.50.'],
  ['12.345', 'Use at most two decimals, like 12.35.'],
  ['1,000', 'Use at most two decimals, like 12.35.'],
  ['0', 'The amount must be more than €0.00.'],
  ['0,00', 'The amount must be more than €0.00.'],
  ['-5', 'The amount must be more than €0.00.'],
  ['1000000', 'The amount can be at most €999999.99.'],
  ['9'.repeat(400), 'The amount can be at most €999999.99.'],
])('refuses "%s"', (text, error) => {
  expect(parseAmount(text)).toEqual({ error });
});

test('writes amounts with two decimals', () => {
  expect(formatAmount(4500)).toBe('45.00');
  expect(formatEuros(1250)).toBe('€12.50');
  expect(formatEuros(5)).toBe('€0.05');
});

test('writes a balance with its sign', () => {
  expect([1250, -1250, -5, 0].map(formatBalance)).toEqual(['+€12.50', '−€12.50', '−€0.05', '€0.00']);
});

test('a kept amount is whole cents above zero', () => {
  expect(isAmount(1)).toBe(true);
  for (const cents of [0, -1, 1.5, '100', undefined, 100000000]) expect(isAmount(cents)).toBe(false);
});
