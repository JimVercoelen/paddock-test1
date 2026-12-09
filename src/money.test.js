import { expect, test } from 'vitest';
import { amountInput, amountMessages, formatCents, parseAmount, shareCents } from './money.js';

test.each([
  ['12,50', 1250],
  ['12.50', 1250],
  ['12', 1200],
  ['12,5', 1250],
  [' € 12,50 ', 1250],
  ['0,01', 1],
])('accepts "%s"', (text, cents) => {
  expect(parseAmount(text)).toEqual({ cents });
});

test.each([
  ['', amountMessages.missing],
  ['twelve', amountMessages.missing],
  ['1.234,50', amountMessages.missing],
  ['99999999999999999', amountMessages.missing],
  ['0', amountMessages.notPositive],
  ['0,00', amountMessages.notPositive],
  ['-5', amountMessages.notPositive],
  ['12,505', amountMessages.decimals],
])('refuses "%s"', (text, error) => {
  expect(parseAmount(text)).toEqual({ error });
});

test('shows cents as euro', () => {
  expect(formatCents(1250)).toBe('€12,50');
  expect(formatCents(5)).toBe('€0,05');
  expect(formatCents(123450)).toBe('€1.234,50');
});

test('a saved amount put back in the field is read as the same amount', () => {
  expect(amountInput(123450)).toBe('1234,50');
  expect(parseAmount(amountInput(123450))).toEqual({ cents: 123450 });
});

test('the share is rounded down to whole cents', () => {
  expect(shareCents(1000, 3)).toBe(333);
  expect(shareCents(1000, 4)).toBe(250);
  expect(shareCents(1000, 0)).toBe(0);
});
