import { describe, expect, it } from 'vitest';
import { tripBalances } from './balances';
import type { Cost, Trip } from './trip';

const friends = [
  { id: 'f1', name: 'Sam' },
  { id: 'f2', name: 'Lou' },
  { id: 'f3', name: 'Ada' },
  { id: 'f4', name: 'Kit' },
];

function trip(costs: Cost[]): Trip {
  return { name: 'Weekend in the hills', friends, costs };
}

function cost(id: string, amountCents: number, paidBy: string, joinedBy: string[]): Cost {
  return { id, what: `Cost ${id}`, amountCents, paidBy, joinedBy };
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

describe('tripBalances', () => {
  it('is paid minus shares per friend, in friend order', () => {
    const balances = tripBalances(trip([cost('c1', 1000, 'f1', ['f1', 'f2', 'f3'])]));
    expect(balances).toEqual([
      { friendId: 'f1', paidCents: 1000, shareCents: 334, balanceCents: 666 },
      { friendId: 'f2', paidCents: 0, shareCents: 333, balanceCents: -333 },
      { friendId: 'f3', paidCents: 0, shareCents: 333, balanceCents: -333 },
      { friendId: 'f4', paidCents: 0, shareCents: 0, balanceCents: 0 },
    ]);
  });

  it('adds up several costs with different people joining', () => {
    const balances = tripBalances(
      trip([
        cost('c1', 8000, 'f1', ['f1', 'f2', 'f3', 'f4']),
        cost('c2', 3000, 'f2', ['f2', 'f3']),
        cost('c3', 1001, 'f4', ['f3']),
      ]),
    );
    expect(balances.map((b) => [b.paidCents, b.shareCents, b.balanceCents])).toEqual([
      [8000, 2000, 6000],
      [3000, 3500, -500],
      [0, 4501, -4501],
      [1001, 2000, -999],
    ]);
  });

  it('lets a payer who did not join be owed the whole cost', () => {
    const balances = tripBalances(trip([cost('c1', 4200, 'f4', ['f1', 'f2'])]));
    expect(balances.find((b) => b.friendId === 'f4')).toMatchObject({ paidCents: 4200, shareCents: 0, balanceCents: 4200 });
  });

  it('gives everyone a zero balance with no costs', () => {
    expect(tripBalances(trip([])).every((b) => b.balanceCents === 0 && b.paidCents === 0)).toBe(true);
  });

  it('always adds up to zero, for 8 friends and many odd costs', () => {
    const eight = Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, name: `Friend ${i}` }));
    const costs: Cost[] = [];
    for (let i = 0; i < 40; i++) {
      const joined = eight.filter((_, j) => (i * 7 + j * 3) % 5 !== 0).map((f) => f.id);
      costs.push(cost(`c${i}`, 101 + i * 37, eight[i % 8].id, joined.length ? joined : [eight[0].id]));
    }
    const balances = tripBalances({ name: 'Big trip', friends: eight, costs });
    expect(balances).toHaveLength(8);
    expect(sum(balances.map((b) => b.balanceCents))).toBe(0);
    expect(sum(balances.map((b) => b.paidCents))).toBe(sum(costs.map((c) => c.amountCents)));
    expect(sum(balances.map((b) => b.shareCents))).toBe(sum(costs.map((c) => c.amountCents)));
  });

  it('leaves out a cost from broken saved data instead of crashing', () => {
    const good = cost('ok', 900, 'f1', ['f1', 'f2', 'f3']);
    const broken = [
      cost('zero', 0, 'f1', ['f2']),
      cost('negative', -500, 'f1', ['f2']),
      cost('nobody', 500, 'f1', []),
      cost('stranger-paid', 500, 'f9', ['f2']),
      cost('stranger-joined', 500, 'f1', ['f2', 'f9']),
      cost('twice', 500, 'f1', ['f2', 'f2']),
    ];
    const balances = tripBalances(trip([good, ...broken]));
    expect(balances).toEqual(tripBalances(trip([good])));
    expect(sum(balances.map((b) => b.balanceCents))).toBe(0);
  });
});
