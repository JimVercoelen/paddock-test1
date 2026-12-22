import { expect, test } from 'vitest';
import { splitEqually, totalSpent, workOutBalances } from './split.js';

const people = [
  { id: 1, name: 'Sam' },
  { id: 2, name: 'Noor' },
  { id: 3, name: 'Lotte' },
  { id: 4, name: 'Daan' },
];
const cost = (cents, paidBy, joined) => ({ cents, paidBy, joined });
const balancesOf = (costs) => workOutBalances({ people, costs }).map(({ balance }) => balance);

test.each([
  [4500, 3, [1500, 1500, 1500]],
  [1000, 3, [334, 333, 333]],
  [1001, 3, [334, 334, 333]],
  [1, 3, [1, 0, 0]],
  [4500, 1, [4500]],
])('splits %i cents among %i', (cents, count, shares) => {
  expect(splitEqually(cents, count)).toEqual(shares);
});

test('a balance is what someone paid minus their share', () => {
  const costs = [
    cost(48000, 2, [1, 2, 3, 4]),
    cost(8640, 1, [1, 2, 3, 4]),
    cost(6300, 4, [1, 3, 4]),
    cost(13200, 3, [1, 2, 3, 4]),
    cost(4500, 1, [1, 2, 3]),
  ];
  expect(workOutBalances({ people, costs })).toEqual([
    { id: 1, name: 'Sam', paid: 13140, share: 21060, balance: -7920 },
    { id: 2, name: 'Noor', paid: 48000, share: 18960, balance: 29040 },
    { id: 3, name: 'Lotte', paid: 13200, share: 21060, balance: -7860 },
    { id: 4, name: 'Daan', paid: 6300, share: 19560, balance: -13260 },
  ]);
  expect(totalSpent(costs)).toBe(80640);
});

test('left-over cents go to who joined, in the order of the trip', () => {
  const [sam, noor, lotte, daan] = workOutBalances({ people, costs: [cost(1000, 1, [4, 3, 2])] });
  expect([sam.share, noor.share, lotte.share, daan.share]).toEqual([0, 334, 333, 333]);
});

test('someone who paid but did not join gets everything back', () => {
  expect(balancesOf([cost(1000, 1, [2, 3])])).toEqual([1000, -500, -500, 0]);
});

test('without costs everyone is at zero', () => {
  expect(balancesOf([])).toEqual([0, 0, 0, 0]);
  expect(totalSpent([])).toBe(0);
});

test('balances always add up to exactly zero', () => {
  const costs = [1, 2, 7, 1000, 1001, 99_999_999, 333, 85].map((cents, index) =>
    cost(cents, (index % 4) + 1, [1, 2, 3, 4].slice(index % 3)),
  );
  expect(balancesOf(costs).reduce((total, balance) => total + balance, 0)).toBe(0);
});
