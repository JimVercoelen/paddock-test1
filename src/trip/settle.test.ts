import { describe, expect, it } from 'vitest';
import type { Cost, Trip } from './model';
import { balances, isEven, settleUp, type Balance, type Payment } from './settle';

function trip(friendIds: string[], costs: Omit<Cost, 'id'>[]): Trip {
  return {
    version: 1,
    name: 'Weekend',
    currency: 'EUR',
    friends: friendIds.map((id, i) => ({ id, name: id, colour: i })),
    costs: costs.map((c, i) => ({ ...c, id: `c${i}`, what: c.what || `Cost ${i}` })),
    started: true,
  };
}

const total = (list: Balance[]) => list.reduce((sum, b) => sum + b.netCents, 0);
const net = (list: Balance[]) => Object.fromEntries(list.map((b) => [b.friendId, b.netCents]));

/** Applies the payments to the balances: what is still owed or due per friend afterwards. */
function after(list: Balance[], payments: Payment[]): Record<string, number> {
  const left = net(list);
  for (const p of payments) {
    left[p.from] += p.cents;
    left[p.to] -= p.cents;
  }
  return left;
}

/** The worked example trip: a cabin for all four, a dinner for three, a boat for three. */
const example = trip(
  ['anna', 'ben', 'cas', 'dewi'],
  [
    { what: 'Cabin', amountCents: 40000, paidBy: 'anna', joined: ['anna', 'ben', 'cas', 'dewi'] },
    { what: 'Dinner', amountCents: 9000, paidBy: 'ben', joined: ['anna', 'ben', 'cas'] },
    { what: 'Boat', amountCents: 6000, paidBy: 'cas', joined: ['ben', 'cas', 'dewi'] },
  ],
);

describe('balances (Done when 1, 2)', () => {
  it('works out paid, share and paid minus share for the example trip', () => {
    expect(balances(example)).toEqual([
      { friendId: 'anna', paidCents: 40000, shareCents: 13000, netCents: 27000 },
      { friendId: 'ben', paidCents: 9000, shareCents: 15000, netCents: -6000 },
      { friendId: 'cas', paidCents: 6000, shareCents: 15000, netCents: -9000 },
      { friendId: 'dewi', paidCents: 0, shareCents: 12000, netCents: -12000 },
    ]);
    expect(total(balances(example))).toBe(0);
  });

  it('leaves no cent out with uneven cents (€ 10,00 among 3)', () => {
    const t = trip(['a', 'b', 'c'], [{ what: 'Taxi', amountCents: 1000, paidBy: 'a', joined: ['a', 'b', 'c'] }]);
    const list = balances(t);
    expect(list.map((b) => b.shareCents)).toEqual([334, 333, 333]);
    expect(list.reduce((sum, b) => sum + b.shareCents, 0)).toBe(1000);
    expect(net(list)).toEqual({ a: 666, b: -333, c: -333 });
    expect(total(list)).toBe(0);
  });

  it('gives leftover cents in the trip order, whatever order the cost lists who joined', () => {
    const t = trip(['a', 'b', 'c'], [{ what: 'Taxi', amountCents: 1000, paidBy: 'a', joined: ['c', 'b', 'a'] }]);
    expect(balances(t).map((b) => b.shareCents)).toEqual([334, 333, 333]);
  });

  it('shows someone in no costs as even', () => {
    const t = trip(['a', 'b', 'c', 'd'], [{ what: 'Lunch', amountCents: 3000, paidBy: 'a', joined: ['a', 'b', 'c'] }]);
    expect(balances(t)[3]).toEqual({ friendId: 'd', paidCents: 0, shareCents: 0, netCents: 0 });
    expect(total(balances(t))).toBe(0);
  });

  it('counts a payer who did not join the cost', () => {
    const t = trip(['a', 'b', 'c'], [{ what: 'Gift', amountCents: 2000, paidBy: 'a', joined: ['b', 'c'] }]);
    expect(net(balances(t))).toEqual({ a: 2000, b: -1000, c: -1000 });
  });

  it('leaves out a cost whose payer or everyone who joined is no longer on the trip', () => {
    const t = trip(
      ['a', 'b', 'c'],
      [
        { what: 'Gone payer', amountCents: 5000, paidBy: 'zed', joined: ['a', 'b'] },
        { what: 'Gone joiners', amountCents: 5000, paidBy: 'a', joined: ['zed'] },
        { what: 'Half gone', amountCents: 900, paidBy: 'a', joined: ['zed', 'b', 'c'] },
      ],
    );
    expect(net(balances(t))).toEqual({ a: 900, b: -450, c: -450 });
    expect(total(balances(t))).toBe(0);
  });

  it('is all zero for a trip with no costs', () => {
    const list = balances(trip(['a', 'b', 'c'], []));
    expect(list.every((b) => b.paidCents === 0 && b.shareCents === 0 && b.netCents === 0)).toBe(true);
  });
});

describe('who pays whom (Done when 3)', () => {
  it('has the biggest debtor pay the biggest creditor in the example trip', () => {
    const list = balances(example);
    expect(settleUp(list)).toEqual([
      { from: 'dewi', to: 'anna', cents: 12000 },
      { from: 'cas', to: 'anna', cents: 9000 },
      { from: 'ben', to: 'anna', cents: 6000 },
    ]);
    expect(Object.values(after(list, settleUp(list))).every((v) => v === 0)).toBe(true);
  });

  it('splits a debt over two creditors when one is paid in full', () => {
    const t = trip(
      ['a', 'b', 'c'],
      [
        { what: 'Hotel', amountCents: 6000, paidBy: 'a', joined: ['a', 'b', 'c'] },
        { what: 'Train', amountCents: 3000, paidBy: 'b', joined: ['a', 'b', 'c'] },
      ],
    );
    // a +3000, b 0, c -3000 → c pays a.
    expect(settleUp(balances(t))).toEqual([{ from: 'c', to: 'a', cents: 3000 }]);

    const u = trip(
      ['a', 'b', 'c'],
      [
        { what: 'Hotel', amountCents: 6000, paidBy: 'a', joined: ['c'] },
        { what: 'Train', amountCents: 2000, paidBy: 'b', joined: ['c'] },
      ],
    );
    // a +6000, b +2000, c -8000 → c pays a first, then b.
    expect(settleUp(balances(u))).toEqual([
      { from: 'c', to: 'a', cents: 6000 },
      { from: 'c', to: 'b', cents: 2000 },
    ]);
  });

  it('settles uneven cents to the cent, ties going to whoever comes first', () => {
    const t = trip(['a', 'b', 'c'], [{ what: 'Taxi', amountCents: 1000, paidBy: 'a', joined: ['a', 'b', 'c'] }]);
    expect(settleUp(balances(t))).toEqual([
      { from: 'b', to: 'a', cents: 333 },
      { from: 'c', to: 'a', cents: 333 },
    ]);
  });

  it('leaves someone in no costs out of the payments', () => {
    const t = trip(['a', 'b', 'c', 'd'], [{ what: 'Lunch', amountCents: 3000, paidBy: 'a', joined: ['a', 'b', 'c'] }]);
    const payments = settleUp(balances(t));
    expect(payments).toEqual([
      { from: 'b', to: 'a', cents: 1000 },
      { from: 'c', to: 'a', cents: 1000 },
    ]);
    expect(payments.some((p) => p.from === 'd' || p.to === 'd')).toBe(false);
  });

  it('has no payments for a trip already even', () => {
    const t = trip(
      ['a', 'b', 'c'],
      [
        { what: 'Breakfast', amountCents: 1500, paidBy: 'a', joined: ['a', 'b', 'c'] },
        { what: 'Lunch', amountCents: 1500, paidBy: 'b', joined: ['a', 'b', 'c'] },
        { what: 'Dinner', amountCents: 1500, paidBy: 'c', joined: ['a', 'b', 'c'] },
      ],
    );
    const list = balances(t);
    expect(isEven(list)).toBe(true);
    expect(settleUp(list)).toEqual([]);
    expect(isEven(balances(trip(['a', 'b', 'c'], [])))).toBe(true);
  });

  it('is not even once someone owes', () => {
    expect(isEven(balances(example))).toBe(false);
  });

  it('gives the same list every time', () => {
    expect(settleUp(balances(example))).toEqual(settleUp(balances(example)));
  });
});

describe('many random trips (Done when 1, 2, 3)', () => {
  /** A small seeded random generator, so a failure can be repeated. */
  function random(seed: number) {
    let s = seed >>> 0;
    return (n: number) => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s % n;
    };
  }

  it('always adds up to 0 and every payment list leaves everyone even', () => {
    const pick = random(42);
    for (let round = 0; round < 500; round += 1) {
      const ids = Array.from({ length: 3 + pick(6) }, (_, i) => `f${i}`);
      const costs = Array.from({ length: pick(12) }, () => {
        const joined = ids.filter(() => pick(2) === 1);
        return {
          what: 'x',
          amountCents: 1 + pick(100000),
          paidBy: ids[pick(ids.length)],
          joined: joined.length ? joined : [ids[0]],
        };
      });
      const list = balances(trip(ids, costs));
      expect(total(list)).toBe(0);

      const payments = settleUp(list);
      const notEven = list.filter((b) => b.netCents !== 0).length;
      expect(payments.length).toBeLessThanOrEqual(Math.max(0, notEven - 1));
      expect(payments.every((p) => Number.isInteger(p.cents) && p.cents > 0 && p.from !== p.to)).toBe(true);
      expect(Object.values(after(list, payments)).every((v) => v === 0)).toBe(true);
    }
  });
});
