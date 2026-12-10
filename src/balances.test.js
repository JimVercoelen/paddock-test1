import { describe, expect, test } from 'vitest';
import { balances, settle, splitCost } from './balances.js';

const trip = (names, costs = []) => ({
  people: names.map((name) => ({ id: name, name })),
  costs: costs.map(([paidBy, amountCents, joinedBy = names]) => ({ paidBy, amountCents, joinedBy })),
});

// Rows as settle() takes them, from { name: balanceCents }.
const rowsOf = (cents) => Object.entries(cents).map(([personId, balanceCents]) => ({ personId, balanceCents }));

// What is left of every balance once all payments are made.
const after = (rows, payments) => {
  const left = Object.fromEntries(rows.map((r) => [r.personId, r.balanceCents]));
  for (const { from, to, cents } of payments) {
    left[from] += cents;
    left[to] -= cents;
  }
  return Object.values(left);
};

describe('splitting a cost', () => {
  const three = ['Anna', 'Ben', 'Cleo'];
  const split = (paidBy, cents, joinedBy = three) =>
    Object.fromEntries(splitCost(trip(three), { paidBy, amountCents: cents, joinedBy }));

  test('is equal among the people who joined', () => {
    expect(split('Anna', 900)).toEqual({ Anna: 300, Ben: 300, Cleo: 300 });
    expect(split('Anna', 900, ['Anna', 'Cleo'])).toEqual({ Anna: 450, Cleo: 450 });
  });

  test('€10 three ways: the payer carries the extra cent', () => {
    expect(split('Ben', 1000)).toEqual({ Anna: 333, Ben: 334, Cleo: 333 });
  });

  test('a payer who did not join carries only the leftover cents', () => {
    expect(split('Anna', 1001, ['Ben', 'Cleo'])).toEqual({ Anna: 1, Ben: 500, Cleo: 500 });
    expect(split('Anna', 1000, ['Ben', 'Cleo'])).toEqual({ Ben: 500, Cleo: 500 });
  });

  test('an amount smaller than the number of people stays with the payer', () => {
    expect(split('Cleo', 2)).toEqual({ Anna: 0, Ben: 0, Cleo: 2 });
  });
});

describe('balances', () => {
  test('hold what each person paid, their share and the difference', () => {
    const rows = balances(trip(['Anna', 'Ben', 'Cleo'], [['Anna', 9000], ['Ben', 3000, ['Ben', 'Cleo']]]));
    expect(rows.map((r) => [r.name, r.paidCents, r.shareCents, r.balanceCents])).toEqual([
      ['Anna', 9000, 3000, 6000],
      ['Ben', 3000, 4500, -1500],
      ['Cleo', 0, 4500, -4500],
    ]);
  });

  test('what is got back and what is owed add up to the same, to the cent', () => {
    const rows = balances(
      trip(['Anna', 'Ben', 'Cleo', 'Daan'], [['Anna', 1000, ['Anna', 'Ben', 'Cleo']], ['Ben', 1, ['Cleo', 'Daan']], ['Daan', 9999]]),
    );
    expect(rows.reduce((total, r) => total + r.balanceCents, 0)).toBe(0);
  });
});

describe('settling up', () => {
  test('one person owed by two takes two payments, biggest first', () => {
    expect(settle(rowsOf({ Anna: 6000, Ben: -1500, Cleo: -4500 }))).toEqual([
      { from: 'Cleo', to: 'Anna', cents: 4500 },
      { from: 'Ben', to: 'Anna', cents: 1500 },
    ]);
  });

  test('two pairs that cancel out take one payment each', () => {
    expect(settle(rowsOf({ Anna: 500, Ben: 300, Cleo: -300, Daan: -500 }))).toEqual([
      { from: 'Daan', to: 'Anna', cents: 500 },
      { from: 'Cleo', to: 'Ben', cents: 300 },
    ]);
  });

  test('takes no more payments than needed where biggest-to-biggest would', () => {
    // Paying the biggest debt to the biggest credit over and over needs 4 here; 3 is enough.
    const rows = rowsOf({ Anna: 600, Ben: 400, Cleo: -400, Daan: -300, Eva: -300 });
    const payments = settle(rows);
    expect(payments).toHaveLength(3);
    expect(after(rows, payments)).toEqual([0, 0, 0, 0, 0]);
  });

  test('settles eight people completely', () => {
    const rows = rowsOf({ a: 701, b: 299, c: 450, d: 50, e: -333, f: -667, g: -499, h: -1 });
    const payments = settle(rows);
    expect(payments.length).toBeLessThanOrEqual(7);
    expect(payments.every((p) => p.cents > 0)).toBe(true);
    expect(after(rows, payments)).toEqual(Array(8).fill(0));
  });

  test('someone who is even is in no payment', () => {
    expect(settle(rowsOf({ Anna: 500, Ben: 0, Cleo: -500 }))).toEqual([{ from: 'Cleo', to: 'Anna', cents: 500 }]);
  });

  test('nothing is paid with no costs, or with everyone even', () => {
    expect(settle(balances(trip(['Anna', 'Ben', 'Cleo'])))).toEqual([]);
    expect(settle(balances(trip(['Anna', 'Ben', 'Cleo'], [['Anna', 500, ['Anna']]])))).toEqual([]);
  });
});
