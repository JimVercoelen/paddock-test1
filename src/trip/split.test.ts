import { describe, expect, it } from 'vitest';
import { shareRange, splitEqually } from './split';

const sum = (shares: { cents: number }[]) => shares.reduce((total, s) => total + s.cents, 0);

describe('splitting a cost equally (Done when 6)', () => {
  it('splits evenly when the cents divide', () => {
    expect(splitEqually(6000, ['a', 'b', 'c'])).toEqual([
      { friendId: 'a', cents: 2000 },
      { friendId: 'b', cents: 2000 },
      { friendId: 'c', cents: 2000 },
    ]);
  });

  it('gives leftover cents one by one in the order given, so no cent is lost', () => {
    const shares = splitEqually(1000, ['a', 'b', 'c']);
    expect(shares.map((s) => s.cents)).toEqual([334, 333, 333]);
    expect(sum(shares)).toBe(1000);

    const two = splitEqually(1002, ['a', 'b', 'c', 'd']);
    expect(two.map((s) => s.cents)).toEqual([251, 251, 250, 250]);
    expect(sum(two)).toBe(1002);
  });

  it('always adds up to the amount', () => {
    for (let amount = 1; amount <= 500; amount += 7) {
      for (let people = 1; people <= 8; people += 1) {
        const joined = Array.from({ length: people }, (_, i) => `f${i}`);
        expect(sum(splitEqually(amount, joined))).toBe(amount);
      }
    }
  });

  it('has no shares when nobody joined, and refuses amounts that are not whole cents', () => {
    expect(splitEqually(1000, [])).toEqual([]);
    expect(() => splitEqually(10.5, ['a'])).toThrow();
  });

  it('gives the smallest and biggest share', () => {
    expect(shareRange(6000, 3)).toEqual({ low: 2000, high: 2000 });
    expect(shareRange(1000, 3)).toEqual({ low: 333, high: 334 });
    expect(shareRange(1000, 0)).toBeNull();
  });
});
