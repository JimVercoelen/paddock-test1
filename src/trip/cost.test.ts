import { describe, expect, it } from 'vitest';
import {
  COST_MESSAGES,
  addFriend,
  amountText,
  checkCost,
  draftFrom,
  emptyDraft,
  emptyTrip,
  parseAmount,
  removeCost,
  saveCost,
  type CostDraft,
  type Trip,
} from './model';

function withFriends(names: string[]): Trip {
  let trip = emptyTrip();
  names.forEach((name, i) => {
    const result = addFriend(trip, name, `f${i}`);
    if (!result.ok) throw new Error(result.error);
    trip = result.trip;
  });
  return trip;
}

const trip = withFriends(['Anna', 'Bram', 'Cas']);
const good: CostDraft = { what: 'Dinner', amount: '60,00', paidBy: 'f0', joined: ['f0', 'f1', 'f2'] };

describe('reading a typed amount', () => {
  it.each([
    ['12', 1200],
    ['12,5', 1250],
    ['12,50', 1250],
    ['12.50', 1250],
    ['1.234,56', 123456],
    ['1,234.56', 123456],
    ['1.234', 123400],
    ['€ 12,50', 1250],
    [' 0,05 ', 5],
    [',50', 50],
    ['0', 0],
  ])('reads "%s" as %i cents', (typed, cents) => {
    expect(parseAmount(typed)).toBe(cents);
  });

  it.each(['', 'abc', '12,5,0', '-5', '1.23.4', '€', '0,001', '0.123', '01.234'])('refuses "%s"', (typed) => {
    expect(parseAmount(typed)).toBeNull();
  });

  it('shows cents back in the field as "12,50"', () => {
    expect(amountText(1250)).toBe('12,50');
    expect(amountText(5)).toBe('0,05');
    expect(amountText(123456)).toBe('1234,56');
    expect(parseAmount(amountText(123456))).toBe(123456);
  });
});

describe('the cost rules (Done when 1)', () => {
  it('lists every problem with its agreed message', () => {
    const { problems } = checkCost(trip, { what: '  ', amount: '', paidBy: null, joined: [] });
    expect(problems).toEqual({
      what: COST_MESSAGES.whatMissing,
      amount: COST_MESSAGES.amount,
      paidBy: COST_MESSAGES.payer,
      joined: COST_MESSAGES.nobodyJoined,
    });
    expect(COST_MESSAGES).toEqual({
      whatMissing: 'Type what the cost was for.',
      amount: 'Type an amount above € 0,00, like 12,50.',
      payer: 'Pick who paid.',
      nobodyJoined: 'Pick at least one person who joined.',
      summary: "This cost can't be saved yet. Check the lines in red.",
    });
  });

  it.each(['0', '0,00', 'twelve'])('refuses the amount "%s"', (amount) => {
    expect(checkCost(trip, { ...good, amount }).problems).toEqual({ amount: COST_MESSAGES.amount });
  });

  it('refuses a payer or joined friends no longer on the trip', () => {
    expect(checkCost(trip, { ...good, paidBy: 'gone', joined: ['gone'] }).problems).toEqual({
      paidBy: COST_MESSAGES.payer,
      joined: COST_MESSAGES.nobodyJoined,
    });
  });

  it('saves a good cost in whole cents with a tidied name', () => {
    const result = saveCost(trip, { ...good, what: '  Dinner   Saturday ', amount: '1.234,56' }, 'c1');
    if (!result.ok) throw new Error('expected it to save');
    expect(result.trip.costs).toEqual([
      { id: 'c1', what: 'Dinner Saturday', amountCents: 123456, paidBy: 'f0', joined: ['f0', 'f1', 'f2'] },
    ]);
  });

  it('does not save a cost with problems', () => {
    const result = saveCost(trip, { ...good, paidBy: null });
    expect(result).toEqual({ ok: false, problems: { paidBy: COST_MESSAGES.payer } });
  });

  it('keeps who joined in the trip order, without doubles or friends no longer on it', () => {
    const result = saveCost(trip, { ...good, joined: ['f2', 'gone', 'f0', 'f2'] }, 'c1');
    if (!result.ok) throw new Error('expected it to save');
    expect(result.cost.joined).toEqual(['f0', 'f2']);
  });
});

describe('everyone joined by default (Done when 2)', () => {
  it('starts a new cost with everyone joined and nobody as payer', () => {
    expect(emptyDraft(trip)).toEqual({ what: '', amount: '', paidBy: null, joined: ['f0', 'f1', 'f2'] });
  });
});

describe('fixing and removing a cost (Done when 3)', () => {
  const saved = (() => {
    const result = saveCost(trip, good, 'c1');
    if (!result.ok) throw new Error('expected it to save');
    return result.trip;
  })();

  it('opens a saved cost filled in', () => {
    expect(draftFrom(saved.costs[0])).toEqual({ what: 'Dinner', amount: '60,00', paidBy: 'f0', joined: ['f0', 'f1', 'f2'] });
  });

  it('fixes the cost in its place instead of adding another', () => {
    const second = saveCost(saved, { ...good, what: 'Fuel', amount: '40' }, 'c2');
    if (!second.ok) throw new Error('expected it to save');
    const fixed = saveCost(second.trip, { ...good, amount: '75,50', paidBy: 'f1' }, 'c1');
    if (!fixed.ok) throw new Error('expected it to save');
    expect(fixed.trip.costs.map((c) => [c.id, c.amountCents, c.paidBy])).toEqual([
      ['c1', 7550, 'f1'],
      ['c2', 4000, 'f0'],
    ]);
  });

  it('removes only that cost', () => {
    const second = saveCost(saved, { ...good, what: 'Fuel' }, 'c2');
    if (!second.ok) throw new Error('expected it to save');
    expect(removeCost(second.trip, 'c1').costs.map((c) => c.id)).toEqual(['c2']);
    expect(removeCost(second.trip, 'nope').costs).toHaveLength(2);
  });
});
