import { describe, expect, it } from 'vitest';
import {
  MESSAGES,
  centsToInput,
  checkCostDraft,
  costFromDraft,
  inFriendOrder,
  parseEuro,
  putCost,
  removeCost,
  tripTotal,
  type CostDraft,
} from './costs';
import type { Trip } from './trip';

const trip: Trip = {
  name: 'Weekend in the hills',
  friends: [
    { id: 'f1', name: 'Sam' },
    { id: 'f2', name: 'Lou' },
    { id: 'f3', name: 'Ada' },
  ],
  costs: [
    { id: 'c1', what: 'Groceries', amountCents: 1000, paidBy: 'f1', joinedBy: ['f1', 'f2'] },
    { id: 'c2', what: 'Fuel', amountCents: 4200, paidBy: 'f2', joinedBy: ['f1', 'f2', 'f3'] },
  ],
};

const draft = (over: Partial<CostDraft> = {}): CostDraft => ({
  what: 'Dinner',
  amount: '30',
  paidBy: 'f1',
  joinedBy: ['f1', 'f2', 'f3'],
  ...over,
});

describe('parseEuro', () => {
  it.each([
    ['12', 1200],
    ['12.5', 1250],
    ['12.50', 1250],
    ['12,50', 1250],
    ['0.01', 1],
    ['.5', 50],
    ['€ 7', 700],
    ['  3.40 ', 340],
    ['1,234.50', 123450],
    ['1000000', 100_000_000],
  ])('reads "%s" as %i cents', (text, cents) => {
    expect(parseEuro(text)).toEqual({ ok: true, cents });
  });

  it.each(['', '   ', '€'])('"%s" is empty', (text) => {
    expect(parseEuro(text)).toEqual({ ok: false, reason: 'empty' });
  });

  it.each(['0', '0.00', '0,0'])('"%s" is zero', (text) => {
    expect(parseEuro(text)).toEqual({ ok: false, reason: 'zero' });
  });

  it.each(['abc', '-5', '12.345', '1,234', '12.5.0', '.', '1000000.01', '1e3', '12,34.5'])(
    'refuses "%s"',
    (text) => {
      expect(parseEuro(text)).toEqual({ ok: false, reason: 'bad' });
    },
  );
});

describe('centsToInput', () => {
  it('shows cents the way the euro field reads them back', () => {
    expect(centsToInput(1250)).toBe('12.50');
    expect(centsToInput(5)).toBe('0.05');
    expect(centsToInput(100_000)).toBe('1000.00');
    expect(parseEuro(centsToInput(334))).toEqual({ ok: true, cents: 334 });
  });
});

describe('inFriendOrder', () => {
  it('puts who joined in the trip order and drops unknown ids', () => {
    expect(inFriendOrder(trip, ['f3', 'x', 'f1'])).toEqual(['f1', 'f3']);
  });
});

describe('checkCostDraft', () => {
  it('has no refusals for a complete cost', () => {
    expect(checkCostDraft(draft(), trip)).toEqual({ hasErrors: false });
  });

  it.each([
    [{ amount: '' }, 'amount', MESSAGES.noAmount],
    [{ amount: '0' }, 'amount', MESSAGES.zeroAmount],
    [{ amount: '-3' }, 'amount', MESSAGES.badAmount],
    [{ joinedBy: [] }, 'joinedBy', MESSAGES.nobodyJoined],
    [{ joinedBy: ['gone'] }, 'joinedBy', MESSAGES.nobodyJoined],
    [{ what: '   ' }, 'what', MESSAGES.noWhat],
    [{ paidBy: null }, 'paidBy', MESSAGES.noPayer],
    [{ paidBy: 'gone' }, 'paidBy', MESSAGES.noPayer],
  ] as const)('%o is refused under %s', (over, field, message) => {
    const result = checkCostDraft(draft(over as Partial<CostDraft>), trip);
    expect(result.hasErrors).toBe(true);
    expect(result[field]).toBe(message);
  });

  it('words the refusals the way the ticket says', () => {
    expect(MESSAGES.noAmount).toBe('Give the cost an amount');
    expect(MESSAGES.zeroAmount).toBe('The amount must be more than €0');
    expect(MESSAGES.badAmount).toBe('Type an amount in euro, like 12.50');
    expect(MESSAGES.nobodyJoined).toBe('Tick at least one person who joined');
    expect(MESSAGES.noWhat).toBe('Say what the cost was');
  });
});

describe('costFromDraft', () => {
  it('builds a cost in cents, who joined in trip order, the name tidied', () => {
    const cost = costFromDraft(draft({ what: '  Late   dinner ', amount: '12,50', joinedBy: ['f3', 'f1'] }), trip);
    expect(cost).toMatchObject({ what: 'Late dinner', amountCents: 1250, paidBy: 'f1', joinedBy: ['f1', 'f3'] });
    expect(cost.id).toBeTruthy();
  });

  it('keeps the id when changing a cost', () => {
    expect(costFromDraft(draft(), trip, 'c2').id).toBe('c2');
  });

  it('gives each new cost its own id', () => {
    expect(costFromDraft(draft(), trip).id).not.toBe(costFromDraft(draft(), trip).id);
  });

  it('refuses to build a cost with refusals', () => {
    expect(() => costFromDraft(draft({ amount: '' }), trip)).toThrow();
    expect(() => costFromDraft(draft({ joinedBy: [] }), trip)).toThrow();
  });
});

describe('putCost, removeCost, tripTotal', () => {
  const cost = { id: 'c3', what: 'Tickets', amountCents: 999, paidBy: 'f3', joinedBy: ['f3'] };

  it('adds a new cost at the end', () => {
    expect(putCost(trip, cost).costs.map((c) => c.id)).toEqual(['c1', 'c2', 'c3']);
  });

  it('swaps a changed cost in place', () => {
    const changed = putCost(trip, { ...trip.costs[0], amountCents: 1500 });
    expect(changed.costs.map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(changed.costs[0].amountCents).toBe(1500);
    expect(trip.costs[0].amountCents).toBe(1000);
  });

  it('removes a cost by id and leaves the rest', () => {
    expect(removeCost(trip, 'c1').costs.map((c) => c.id)).toEqual(['c2']);
    expect(trip.costs).toHaveLength(2);
  });

  it('adds every cost to the trip total', () => {
    expect(tripTotal(trip)).toBe(5200);
    expect(tripTotal({ costs: [] })).toBe(0);
  });
});
