import { describe, expect, test } from 'vitest';
import {
  areCosts,
  checkCost,
  costConflict,
  countCosts,
  describeCost,
  describeShare,
  peopleConflict,
  putCost,
  removeCost,
} from './cost.js';

const people = [
  { id: 1, name: 'Sam' },
  { id: 2, name: 'Noor' },
  { id: 3, name: 'Lotte' },
  { id: 4, name: 'Daan' },
];
const cabin = { id: 1, what: 'Cabin', cents: 48000, paidBy: 2, joined: [1, 2, 3, 4] };
const kayak = { id: 2, what: 'Kayak rental', cents: 4500, paidBy: 1, joined: [1, 2, 3] };
const trip = { name: 'Ardennes weekend', people, costs: [cabin, kayak] };
const draft = (changes) => ({ what: 'Fuel', amount: '63,00', paidBy: 4, joined: [1, 3, 4], ...changes });

describe('checkCost', () => {
  test('accepts a complete cost', () => {
    expect(checkCost(draft())).toEqual({});
  });

  test('accepts a payer who did not join', () => {
    expect(checkCost(draft({ paidBy: 2, joined: [1] }))).toEqual({});
  });

  test('says at each field what to fix', () => {
    expect(checkCost({ what: '  ', amount: '12.345', paidBy: undefined, joined: [] })).toEqual({
      what: 'Say what it was.',
      amount: 'Use at most two decimals, like 12.35.',
      paidBy: 'Pick who paid.',
      joined: 'Pick at least one person who joined.',
    });
  });

  test('refuses an amount of zero', () => {
    expect(checkCost(draft({ amount: '0.00' }))).toEqual({ amount: 'The amount must be more than €0.00.' });
  });
});

describe('putCost', () => {
  test('adds a cost at the end, tidy, in cents and with people in the order of the trip', () => {
    const { costs } = putCost(trip, draft({ what: ' Fuel   there ', joined: [4, 1, 3] }));
    expect(costs).toEqual([cabin, kayak, { id: 3, what: 'Fuel there', cents: 6300, paidBy: 4, joined: [1, 3, 4] }]);
  });

  test('gives the first cost an id', () => {
    expect(putCost({ ...trip, costs: [] }, draft()).costs[0].id).toBe(1);
  });

  test('changes a cost in its place and leaves the others', () => {
    const { costs } = putCost(trip, draft({ id: 1 }));
    expect(costs).toEqual([{ id: 1, what: 'Fuel', cents: 6300, paidBy: 4, joined: [1, 3, 4] }, kayak]);
  });
});

test('removeCost removes only that cost', () => {
  expect(removeCost(trip, 1)).toEqual({ ...trip, costs: [kayak] });
  expect(trip.costs).toHaveLength(2);
});

test('countCosts counts a cost once for who paid, joined or both', () => {
  const costs = [cabin, kayak, { ...kayak, id: 3, paidBy: 4, joined: [1] }];
  expect(people.map(({ id }) => countCosts(costs, id))).toEqual([3, 2, 2, 2]);
  expect(countCosts(costs, 5)).toBe(0);
});

test('describeCost names who joined, or everyone', () => {
  expect(describeCost(cabin, people)).toEqual({ payer: 'Noor', joined: 'everyone' });
  expect(describeCost(kayak, people)).toEqual({ payer: 'Sam', joined: 'Sam, Noor, Lotte' });
});

test.each([
  [4500, 3, '€15.00 each for 3 people.'],
  [1000, 3, '€3.33 or €3.34 each for 3 people.'],
  [4500, 1, '€45.00 for 1 person.'],
])('describeShare splits %i cents among %i', (cents, count, text) => {
  expect(describeShare(cents, count)).toBe(text);
});

describe('a trip changed in another tab', () => {
  test('a cost that is gone or points at someone who is gone is refused', () => {
    expect(costConflict(trip, draft())).toBeUndefined();
    expect(costConflict(trip, draft({ id: 2 }))).toBeUndefined();
    expect(costConflict(trip, draft({ id: 9 }))).toMatch('This cost was removed');
    expect(costConflict(trip, draft({ paidBy: 9 }))).toMatch('Someone in this cost was removed');
    expect(costConflict(trip, draft({ joined: [1, 9] }))).toMatch('Someone in this cost was removed');
  });

  test('a person in a cost has to stay in the trip', () => {
    expect(peopleConflict(trip, people)).toBeUndefined();
    expect(peopleConflict(trip, people.slice(0, 3))).toMatch("Daan was put in a cost in another tab and can't be removed.");
    expect(peopleConflict({ ...trip, costs: [kayak] }, people.slice(0, 3))).toBeUndefined();
  });
});

test('areCosts refuses costs the page cannot use', () => {
  const ids = [1, 2, 3, 4];
  expect(areCosts([], ids)).toBe(true);
  expect(areCosts([cabin, kayak], ids)).toBe(true);
  expect(areCosts(undefined, ids)).toBe(false);
  expect(areCosts([cabin, cabin], ids)).toBe(false);
  for (const wrong of [{ id: 0 }, { what: ' ' }, { cents: 1.5 }, { paidBy: 9 }, { joined: [] }, { joined: [1, 1] }, { joined: [9] }]) {
    expect(areCosts([{ ...cabin, ...wrong }], ids)).toBe(false);
  }
});
