import { describe, expect, test } from 'vitest';
import { centsToInput, formatCents, parseAmount } from './money.js';

describe('reading an amount', () => {
  test.each([
    ['12,50', 1250],
    ['12.50', 1250],
    ['12', 1200],
    ['12.5', 1250],
    ['0,01', 1],
    [' € 12,50 ', 1250],
  ])('"%s" is %i cents', (text, cents) => {
    expect(parseAmount(text)).toEqual({ ok: true, cents });
  });

  test.each([
    ['', 'Fill in the amount, like 12.50.'],
    ['0', 'Use an amount above zero.'],
    ['0,00', 'Use an amount above zero.'],
    ['-5', 'Use an amount above zero.'],
    ['12.505', 'Use cents at most, like 12.50.'],
    ['12,505', 'Use cents at most, like 12.50.'],
    ['twelve', 'Use only numbers, like 12.50.'],
    ['1.234,50', 'Use only numbers, like 12.50.'],
    ['99999999999999999', 'That amount is too large.'],
  ])('"%s" is refused', (text, error) => {
    expect(parseAmount(text)).toEqual({ ok: false, error });
  });
});

test('amounts are shown in euro with two decimals', () => {
  expect(formatCents(1)).toBe('€0.01');
  expect(formatCents(1250)).toBe('€12.50');
  expect(formatCents(128475)).toBe('€1,284.75');
});

test('an amount goes back into the field the way it can be read again', () => {
  expect(centsToInput(128405)).toBe('1284.05');
  expect(parseAmount(centsToInput(128405))).toEqual({ ok: true, cents: 128405 });
});
