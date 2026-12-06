import { describe, expect, it } from 'vitest';
import { splitCost } from './split';

const cents = (amount: number, joined: string[]) => splitCost(amount, joined).map((s) => s.cents);
const total = (amount: number, joined: string[]) => cents(amount, joined).reduce((a, b) => a + b, 0);

describe('splitCost', () => {
  it('gives the extra cent to the first listed: €10 among 3 is 3.34, 3.33, 3.33', () => {
    expect(splitCost(1000, ['f1', 'f2', 'f3'])).toEqual([
      { friendId: 'f1', cents: 334 },
      { friendId: 'f2', cents: 333 },
      { friendId: 'f3', cents: 333 },
    ]);
  });

  it('follows the order given, not the friend ids', () => {
    expect(splitCost(1000, ['f3', 'f1', 'f2'])).toEqual([
      { friendId: 'f3', cents: 334 },
      { friendId: 'f1', cents: 333 },
      { friendId: 'f2', cents: 333 },
    ]);
  });

  it('gives all leftover cents to the first listed', () => {
    expect(cents(11, ['f1', 'f2', 'f3'])).toEqual([5, 3, 3]);
    expect(cents(1007, ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])).toEqual([132, 125, 125, 125, 125, 125, 125, 125]);
  });

  it('splits evenly when it divides', () => {
    expect(cents(1200, ['f1', 'f2', 'f3', 'f4'])).toEqual([300, 300, 300, 300]);
  });

  it('gives the whole cost to one person who joined alone', () => {
    expect(splitCost(4200, ['f2'])).toEqual([{ friendId: 'f2', cents: 4200 }]);
  });

  it('handles fewer cents than people', () => {
    expect(cents(2, ['f1', 'f2', 'f3'])).toEqual([2, 0, 0]);
  });

  it('always adds up to the exact cost, for 1 to 8 people', () => {
    const people = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    for (let n = 1; n <= 8; n++) {
      for (const amount of [1, 7, 99, 100, 1000, 1001, 33333, 123457]) {
        expect(total(amount, people.slice(0, n))).toBe(amount);
      }
    }
  });

  it('refuses an amount that is not whole cents above 0', () => {
    for (const bad of [0, -100, 10.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => splitCost(bad, ['f1'])).toThrow(RangeError);
    }
  });

  it('refuses a cost nobody joined, or someone joining twice', () => {
    expect(() => splitCost(1000, [])).toThrow(RangeError);
    expect(() => splitCost(1000, ['f1', 'f1'])).toThrow(RangeError);
  });
});
