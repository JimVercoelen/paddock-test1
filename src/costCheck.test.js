import { expect, test } from 'vitest';
import { checkCost, checkPersonName, costLine, costsOf } from './costCheck.js';

const trip = {
  people: [{ id: 'a', name: 'Anna' }, { id: 'b', name: 'Ben' }, { id: 'c', name: 'Cas' }, { id: 'd', name: 'Dina' }],
  costs: [
    { id: '1', what: 'Cabin', amountCents: 24000, paidBy: 'b', joinedBy: ['a', 'b', 'c', 'd'] },
    { id: '2', what: 'Kayak rental', amountCents: 4500, paidBy: 'c', joinedBy: ['a', 'c', 'd'] },
  ],
};
const form = { what: ' Groceries ', amount: '12,50', paidBy: 'a', joinedBy: ['c', 'a'] };

test('a filled in cost is cleaned, with who joined in the order of the people', () => {
  expect(checkCost(trip, form)).toMatchObject({
    ok: true,
    cost: { what: 'Groceries', amountCents: 1250, paidBy: 'a', joinedBy: ['a', 'c'] },
  });
});

test.each([
  [{ what: '  ' }, 'what', 'Say what it was.'],
  [{ amount: '' }, 'amount', 'Fill in an amount, like 12,50.'],
  [{ paidBy: undefined }, 'paidBy', 'Pick who paid.'],
  [{ joinedBy: [] }, 'joinedBy', 'Tick at least one person who joined.'],
])('refuses %o', (change, field, message) => {
  const result = checkCost(trip, { ...form, ...change });
  expect(result.ok).toBe(false);
  expect(result.cost).toBeNull();
  expect(result.errors[field]).toBe(message);
});

test('finds the costs someone paid for or joined', () => {
  expect(costsOf(trip, 'b').map((c) => c.what)).toEqual(['Cabin']);
  expect(costsOf(trip, 'c').map((c) => c.what)).toEqual(['Cabin', 'Kayak rental']);
});

test('says who paid and who joined', () => {
  expect(costLine(trip, trip.costs[0])).toBe('Ben paid · everyone joined');
  expect(costLine(trip, trip.costs[1])).toBe('Cas paid · Anna, Cas and Dina joined');
});

test('refuses a name that is already taken or empty', () => {
  expect(checkPersonName(trip, ' anna ').error).toBe('There is already an anna. Make the names different.');
  expect(checkPersonName(trip, '  ').ok).toBe(false);
  expect(checkPersonName(trip, 'Anna', 'a').ok).toBe(true);
  expect(checkPersonName(trip, ' Eva ')).toEqual({ ok: true, name: 'Eva', error: '' });
});
