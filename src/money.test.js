import { expect, test } from 'vitest';
import { plainEuro, readEuro, showEuro } from './money.js';

test.each([
  ['12,50', 1250],
  ['12.50', 1250],
  ['12,5', 1250],
  ['12', 1200],
  [' 0,01 ', 1],
  ['0.07', 7],
  ['19.99', 1999],
  ['1.15', 115],
  ['007', 700],
  ['999999999,99', 99999999999],
])('%j is read as %i cents', (typed, cents) => {
  expect(readEuro(typed)).toBe(cents);
});

test.each(['', '  ', '0', '0,00', '-5', '-0.01', 'abc', '12a', '12,505', '1.250,00', '1,250', '12,', ',50', '1e3', '€5', '1 2', 'Infinity', '1000000000'])(
  '%j is no amount',
  (typed) => {
    expect(readEuro(typed)).toBe(null);
  },
);

test.each([
  [1, '0.01'],
  [70, '0.70'],
  [1250, '12.50'],
  [48000, '480.00'],
  [99999999999, '999999999.99'],
])('%i cents show as %s, and read back the same', (cents, text) => {
  expect(plainEuro(cents)).toBe(text);
  expect(showEuro(cents)).toBe(`€${text}`);
  expect(readEuro(text)).toBe(cents);
});
