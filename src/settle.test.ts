import { describe, expect, it } from 'vitest';
import { settleUp, type BalanceLike, type Payment } from './settle';

function people(cents: number[]): BalanceLike[] {
  return cents.map((balanceCents, i) => ({ friendId: `p${i}`, balanceCents }));
}

/** Applies the payments and returns what each person is left with. */
function after(balances: readonly BalanceLike[], payments: readonly Payment[]): number[] {
  const left = new Map(balances.map((b) => [b.friendId, b.balanceCents]));
  for (const p of payments) {
    left.set(p.from, left.get(p.from)! + p.amountCents);
    left.set(p.to, left.get(p.to)! - p.amountCents);
  }
  return [...left.values()];
}

/**
 * The fewest payments, worked out a second, slow way: try every way of
 * splitting the people who are not even into groups that each add up to zero.
 * Fewest payments = people not even minus the most such groups.
 */
function bruteForceFewest(cents: number[]): number {
  const open = cents.filter((c) => c !== 0);
  function mostGroups(rest: number[]): number {
    if (rest.length === 0) return 0;
    const [first, ...others] = rest;
    let most = -Infinity;
    // Pick the group that holds `first`: every subset of the others joined with it.
    for (let mask = 0; mask < 1 << others.length; mask++) {
      let s = first;
      const remaining: number[] = [];
      others.forEach((c, i) => (mask & (1 << i) ? (s += c) : remaining.push(c)));
      if (s === 0) most = Math.max(most, 1 + mostGroups(remaining));
    }
    return most;
  }
  return open.length - mostGroups(open);
}

/** A small seeded random number generator, so a failure can be repeated. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x80000000;
  };
}

function checkSettles(cents: number[]): Payment[] {
  const balances = people(cents);
  const payments = settleUp(balances);
  expect(after(balances, payments).every((c) => c === 0)).toBe(true);
  for (const p of payments) {
    expect(p.amountCents).toBeGreaterThan(0);
    expect(Number.isSafeInteger(p.amountCents)).toBe(true);
    expect(cents[Number(p.from.slice(1))]).toBeLessThan(0);
    expect(cents[Number(p.to.slice(1))]).toBeGreaterThan(0);
  }
  expect(payments).toHaveLength(bruteForceFewest(cents));
  return payments;
}

describe('settleUp', () => {
  it('has the one who owes pay the one who is owed: Sam pays Lou €42', () => {
    expect(
      settleUp([
        { friendId: 'sam', balanceCents: -4200 },
        { friendId: 'lou', balanceCents: 4200 },
      ]),
    ).toEqual([{ from: 'sam', to: 'lou', amountCents: 4200 }]);
  });

  it('needs no payments when everyone is even', () => {
    expect(settleUp(people([0, 0, 0]))).toEqual([]);
    expect(settleUp([])).toEqual([]);
  });

  it('leaves people who are even out of the payments', () => {
    const payments = checkSettles([0, -500, 0, 500]);
    expect(payments).toEqual([{ from: 'p1', to: 'p3', amountCents: 500 }]);
  });

  it('settles one payer owed by everyone else', () => {
    // €10 among 3, paid by the first: 6.66 owed, two owe 3.33.
    expect(checkSettles([666, -333, -333])).toHaveLength(2);
  });

  it('uses groups that can settle among themselves', () => {
    // {+500, -500} and {+300, -100, -200} each settle on their own: 1 + 2 = 3 payments.
    const payments = checkSettles([500, 300, -500, -100, -200]);
    expect(payments).toHaveLength(3);
    expect(payments).toContainEqual({ from: 'p2', to: 'p0', amountCents: 500 });
  });

  it('beats matching the biggest debtor with the biggest creditor', () => {
    // Greedy: -4 pays 6, -3 pays 4, -3 pays 2, then 1 more: 4 payments.
    // Fewest: {+4, -4} and {+6, -3, -3}: 1 + 2 = 3 payments.
    const payments = checkSettles([600, 400, -400, -300, -300]);
    expect(payments).toHaveLength(3);
    expect(payments).toContainEqual({ from: 'p2', to: 'p1', amountCents: 400 });
  });

  it('settles 8 people with the fewest payments', () => {
    expect(checkSettles([1000, -1000, 250, -250, 700, -300, -400, 0])).toHaveLength(4);
    // {+500, -500}, {+600, -600} and {+700, +400, -300, -800}: 1 + 1 + 3 = 5 payments.
    expect(checkSettles([700, 600, 500, 400, -300, -500, -600, -800])).toHaveLength(5);
  });

  it('matches the slow count on many random groups of up to 8 people', () => {
    const random = seeded(4);
    for (let round = 0; round < 300; round++) {
      const n = 2 + Math.floor(random() * 7);
      const cents = Array.from({ length: n - 1 }, () => {
        // Small amounts make zero-sum groups common, large ones make them rare.
        const scale = random() < 0.5 ? 5 : 5000;
        return Math.round((random() - 0.5) * 2 * scale) * (scale === 5 ? 100 : 1);
      });
      cents.push(-cents.reduce((a, b) => a + b, 0));
      checkSettles(cents);
    }
  });

  it('refuses balances that do not add up to zero or are not whole cents', () => {
    expect(() => settleUp(people([100, -50]))).toThrow(RangeError);
    expect(() => settleUp(people([10.5, -10.5]))).toThrow(RangeError);
  });
});
