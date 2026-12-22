import { expect, test } from 'vitest';
import { settle } from './settle.js';
import { workOutBalances } from './split.js';

const NAMES = ['Sam', 'Noor', 'Lotte', 'Daan', 'Mila', 'Bram', 'Yara', 'Finn'];
const named = (balances) => balances.map((balance, index) => ({ name: NAMES[index], balance }));

const after = (balances, payments) => {
  const left = new Map(balances.map(({ name, balance }) => [name, balance]));
  for (const { from, to, cents } of payments) {
    left.set(from, left.get(from) + cents);
    left.set(to, left.get(to) - cents);
  }
  return [...left.values()];
};

// Repeatable made-up numbers, the same on every run.
const numbers = (seed) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

// The fewest payments found another way: the first person settles with each possible other, one after the other.
const fewest = (amounts) => {
  const [first, ...rest] = amounts.filter((amount) => amount !== 0);
  if (first === undefined) return 0;
  return Math.min(
    ...rest.flatMap((other, index) =>
      first * other < 0 ? [1 + fewest(rest.map((amount, at) => (at === index ? amount + first : amount)))] : [],
    ),
  );
};

test('lists who pays whom, the largest payment first', () => {
  expect(settle(named([-7920, 29040, -7860, -13260]))).toEqual([
    { from: 'Daan', to: 'Noor', cents: 13260 },
    { from: 'Sam', to: 'Noor', cents: 7920 },
    { from: 'Lotte', to: 'Noor', cents: 7860 },
  ]);
});

test('nothing to pay when everyone is at zero', () => {
  expect(settle(named([0, 0, 0]))).toEqual([]);
  expect(settle([])).toEqual([]);
});

test('finds the groups that settle among themselves', () => {
  // Paying the largest first takes 5 payments here; settling 600 with two of 300 and 400 with two of 200 takes 4.
  const balances = named([600, 400, -300, -300, -200, -200]);
  const payments = settle(balances);
  expect(payments).toHaveLength(4);
  expect(after(balances, payments)).toEqual([0, 0, 0, 0, 0, 0]);
});

test('always the fewest payments, and everyone ends at zero', () => {
  const next = numbers(7);
  for (let round = 0; round < 200; round += 1) {
    const amounts = Array.from({ length: 2 + (round % 5) }, () => Math.floor(next() * 11) - 5);
    amounts.push(-amounts.reduce((total, amount) => total + amount, 0));
    const balances = named(amounts);
    const payments = settle(balances);
    expect(payments).toHaveLength(fewest(amounts));
    expect(payments.every(({ cents }) => cents > 0)).toBe(true);
    expect(after(balances, payments).every((left) => left === 0)).toBe(true);
  }
});

test('8 people and 100 costs are worked out within 50 milliseconds', () => {
  const next = numbers(3);
  const people = NAMES.map((name, index) => ({ id: index + 1, name }));
  const costs = Array.from({ length: 100 }, () => {
    const joined = people.map(({ id }) => id).filter(() => next() > 0.3);
    return { cents: 1 + Math.floor(next() * 50000), paidBy: 1 + Math.floor(next() * 8), joined: joined.length ? joined : [1] };
  });
  const started = performance.now();
  const balances = workOutBalances({ people, costs });
  const payments = settle(balances);
  expect(performance.now() - started).toBeLessThan(50);
  expect(payments.length).toBeLessThanOrEqual(7);
  expect(after(balances, payments).every((left) => left === 0)).toBe(true);
});
