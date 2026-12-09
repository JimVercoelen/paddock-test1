import { describe, expect, it } from 'vitest';
import { balances, settlePayments, splitCost } from './settle.js';

const people = (...ids) => ids.map((id) => ({ id, name: id }));
const cost = (amountCents, paidBy, joinedBy) => ({ amountCents, paidBy, joinedBy });
const list = (...cents) => cents.map((c, i) => ({ personId: `p${i}`, cents: c }));

// Every balance after the payments are made.
const after = (before, payments) => {
  const left = new Map(before.map((b) => [b.personId, b.cents]));
  for (const { from, to, cents } of payments) {
    left.set(from, left.get(from) + cents);
    left.set(to, left.get(to) - cents);
  }
  return [...left.values()];
};

describe('splitCost', () => {
  it('splits equally among those who joined', () => {
    expect(splitCost(cost(900, 'anna', ['anna', 'ben', 'cas']))).toEqual({ anna: 300, ben: 300, cas: 300 });
  });

  it('leaves the cents that don\'t divide with the one who paid', () => {
    expect(splitCost(cost(1000, 'anna', ['anna', 'ben', 'cas']))).toEqual({ anna: 334, ben: 333, cas: 333 });
  });

  it('does so too when the one who paid did not join', () => {
    expect(splitCost(cost(1000, 'dina', ['anna', 'ben', 'cas']))).toEqual({ anna: 333, ben: 333, cas: 333, dina: 1 });
  });
});

describe('balances', () => {
  it('gives the example: Ben and Cas owe Anna €3,33 each', () => {
    const trip = { people: people('anna', 'ben', 'cas'), costs: [cost(1000, 'anna', ['anna', 'ben', 'cas'])] };
    expect(balances(trip)).toEqual([
      { personId: 'anna', cents: 666 },
      { personId: 'ben', cents: -333 },
      { personId: 'cas', cents: -333 },
    ]);
    expect(settlePayments(balances(trip))).toEqual([
      { from: 'ben', to: 'anna', cents: 333 },
      { from: 'cas', to: 'anna', cents: 333 },
    ]);
  });

  it('always adds up to exactly zero', () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const costs = Array.from({ length: 60 }, (_, i) => cost(
      1 + ((i * 7919) % 10007),
      ids[i % 8],
      ids.filter((_, j) => ((i + 1) >> (j % 6)) & 1 || j === (i * 3) % 8),
    ));
    const result = balances({ people: people(...ids), costs });
    expect(result.reduce((sum, b) => sum + b.cents, 0)).toBe(0);
    expect(after(result, settlePayments(result))).toEqual(Array(8).fill(0));
  });

  it('is zero for everyone without costs', () => {
    expect(balances({ people: people('a', 'b', 'c'), costs: [] }).map((b) => b.cents)).toEqual([0, 0, 0]);
  });
});

describe('settlePayments', () => {
  it('needs nothing when everyone is even', () => {
    expect(settlePayments(list(0, 0, 0))).toEqual([]);
  });

  // Paying the biggest debt to the biggest credit over the whole group takes 4 here.
  it('finds the groups that settle among themselves', () => {
    const before = list(600, 400, -400, -300, -300);
    const payments = settlePayments(before);
    expect(payments).toHaveLength(3);
    expect(after(before, payments)).toEqual([0, 0, 0, 0, 0]);
  });

  it('settles four pairs of 8 people in 4 payments', () => {
    const before = list(100, 200, 300, 400, -400, -300, -200, -100);
    const payments = settlePayments(before);
    expect(payments).toHaveLength(4);
    expect(after(before, payments)).toEqual(Array(8).fill(0));
  });

  it('puts the biggest payment on top', () => {
    const cents = settlePayments(list(100, 900, 500, -100, -900, -500)).map((p) => p.cents);
    expect(cents).toEqual([900, 500, 100]);
  });

  it('gives the same payments for the same costs, even with equal amounts', () => {
    const before = list(500, 500, -500, -500);
    const expected = [
      { from: 'p2', to: 'p1', cents: 500 },
      { from: 'p3', to: 'p0', cents: 500 },
    ];
    expect(settlePayments(before)).toEqual(expected);
    expect(settlePayments(structuredClone(before))).toEqual(expected);
  });
});
