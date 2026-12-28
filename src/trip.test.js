import { expect, test } from 'vitest';
import {
  addFriend, canAddCost, eraseWarning, groupHint, isFull, removeCost, removeFriend, renameTrip, saveCost, startTrip, whoWasIn,
} from './trip.js';

const tripWith = (...names) =>
  names.reduce((trip, name) => addFriend(trip, name).trip, startTrip('Ardennes weekend').trip);
const namesIn = (trip) => trip.friends.map(({ name }) => name);
const GROCERIES = { what: 'Groceries', amount: '86,40', paidBy: 'f2', joined: ['f1', 'f2', 'f3', 'f4'] };
// Ann, Bo, Cas and Dee (f1 to f4), with Groceries for everyone and a Kayak rental without Dee.
const tripWithCosts = () => {
  const kayak = { what: 'Kayak rental', amount: '90', paidBy: 'f3', joined: ['f1', 'f2', 'f3'] };
  return saveCost(saveCost(tripWith('Ann', 'Bo', 'Cas', 'Dee'), GROCERIES).trip, kayak).trip;
};
const EIGHT = ['Ann', 'Bo', 'Cas', 'Dee', 'Eli', 'Fenna', 'Gijs', 'Hana'];

test('a trip starts with its name and no friends', () => {
  expect(startTrip('  Ardennes weekend ')).toEqual({ trip: { name: 'Ardennes weekend', friends: [], costs: [] } });
});

test('a trip without a name is refused, new or renamed', () => {
  expect(startTrip('  ')).toEqual({ refusal: 'Type a name first.' });
  expect(renameTrip(tripWith('Ann'), '')).toEqual({ refusal: 'Type a name first.' });
});

test('renaming keeps everything else in the trip', () => {
  const trip = tripWithCosts();
  expect(renameTrip(trip, 'Eifel')).toEqual({ trip: { ...trip, name: 'Eifel' } });
});

test('friends stay in the order they were added, each with an id of their own', () => {
  const trip = tripWith('Cas', 'Ann', 'Bo');
  expect(namesIn(trip)).toEqual(['Cas', 'Ann', 'Bo']);
  expect(new Set(trip.friends.map(({ id }) => id)).size).toBe(3);
});

test('a friend added after a removal never gets the id of someone still in the trip', () => {
  const trip = tripWith('Ann', 'Bo', 'Cas');
  const next = addFriend(removeFriend(trip, trip.friends[0].id).trip, 'Dee').trip;
  expect(namesIn(next)).toEqual(['Bo', 'Cas', 'Dee']);
  expect(new Set(next.friends.map(({ id }) => id)).size).toBe(3);
});

test('a friend without a name is refused', () => {
  expect(addFriend(tripWith('Ann'), ' \t ')).toEqual({ refusal: 'Type a name first.' });
});

test.each(['Bo', ' bo ', 'BO'])('the name %j is refused when Bo is already in the trip', (name) => {
  expect(addFriend(tripWith('Ann', 'Bo'), name)).toEqual({
    refusal: 'Bo is already in this trip. Use another name, such as Bo K.',
  });
});

test('a name keeps characters such as < and &', () => {
  expect(namesIn(tripWith('<b>Bo</b> & Co'))).toEqual(['<b>Bo</b> & Co']);
});

test('the eighth friend fits, a ninth is refused', () => {
  const seven = tripWith(...EIGHT.slice(0, 7));
  expect(isFull(seven)).toBe(false);
  const eight = addFriend(seven, 'Hana').trip;
  expect(isFull(eight)).toBe(true);
  expect(addFriend(eight, 'Ivo')).toEqual({ refusal: 'That is everyone: a trip has at most 8 friends.' });
});

test.each([
  [0, 'Add 3 more friends. A trip has 3 to 8.'],
  [2, 'Add 1 more friend. A trip has 3 to 8.'],
  [3, null],
  [7, null],
  [8, 'That is everyone: a trip has at most 8 friends.'],
])('with %i friends the hint is %j', (count, hint) => {
  expect(groupHint(tripWith(...EIGHT.slice(0, count)))).toBe(hint);
});

test.each([
  [0, "Ardennes weekend will be gone for good. You can't get it back."],
  [1, "Ardennes weekend and its 1 friend will be gone for good. You can't get them back."],
  [4, "Ardennes weekend and its 4 friends will be gone for good. You can't get them back."],
])('with %i friends the warning before erasing says what will be gone', (count, warning) => {
  expect(eraseWarning(tripWith(...EIGHT.slice(0, count)))).toBe(warning);
});

test('the warning before erasing names the costs too', () => {
  expect(eraseWarning(tripWithCosts())).toBe("Ardennes weekend, its 4 friends and its 2 costs will be gone for good. You can't get them back.");
});

test('costs can be added from 3 friends on', () => {
  expect(canAddCost(tripWith('Ann', 'Bo'))).toBe(false);
  expect(canAddCost(tripWith('Ann', 'Bo', 'Cas'))).toBe(true);
});

test('a cost is kept in cents, in the order added, with who joined in the order of the friends', () => {
  const trip = saveCost(tripWith('Ann', 'Bo', 'Cas'), { what: '  Boat   trip ', amount: '12.50', paidBy: 'f1', joined: ['f3', 'f2'] }).trip;
  expect(trip.costs).toEqual([{ id: 'c1', what: 'Boat trip', cents: 1250, paidBy: 'f1', joined: ['f2', 'f3'] }]);
  expect(tripWithCosts().costs.map(({ what }) => what)).toEqual(['Groceries', 'Kayak rental']);
});

test.each([
  ['what', { what: '  ' }, 'Say what it was.'],
  ['amount', { amount: '12,505' }, 'Fill in an amount above €0.00 with at most two decimals, such as 12,50.'],
  ['paidBy', { paidBy: undefined }, 'Pick who paid.'],
  ['paidBy', { paidBy: 'f9' }, 'Pick who paid.'],
  ['joined', { joined: [] }, 'Pick at least one friend who joined.'],
])('a cost with a wrong %s is refused for that alone: %j', (field, wrong, words) => {
  expect(saveCost(tripWithCosts(), { ...GROCERIES, ...wrong })).toEqual({ refusals: { [field]: words } });
});

test('everything wrong with a cost is said at once', () => {
  const { refusals } = saveCost(tripWithCosts(), { what: '', amount: '', paidBy: undefined, joined: [] });
  expect(Object.keys(refusals)).toEqual(['what', 'amount', 'paidBy', 'joined']);
});

test('every part of a cost can be changed, in its own place in the list', () => {
  const trip = tripWithCosts();
  const next = saveCost(trip, { id: 'c1', what: 'Dinner', amount: '20', paidBy: 'f4', joined: ['f1'] }).trip;
  expect(next.costs).toEqual([{ id: 'c1', what: 'Dinner', cents: 2000, paidBy: 'f4', joined: ['f1'] }, trip.costs[1]]);
});

test('a cost can be removed, and a new one never gets the id of one still there', () => {
  const trip = removeCost(tripWithCosts(), 'c1').trip;
  expect(trip.costs.map(({ id }) => id)).toEqual(['c2']);
  expect(saveCost(trip, GROCERIES).trip.costs.map(({ id }) => id)).toEqual(['c2', 'c3']);
});

test('the line under a cost says who paid and who joined', () => {
  const trip = tripWithCosts();
  expect(trip.costs.map((cost) => whoWasIn(trip, cost))).toEqual(['Bo paid · everyone joined', 'Cas paid · Ann, Bo and Cas joined']);
  expect(whoWasIn(trip, { paidBy: 'f1', joined: ['f2'] })).toBe('Ann paid · Bo joined');
});

test('a friend who paid or joined a cost stays, and the refusal names those costs', () => {
  const trip = tripWithCosts();
  expect(removeFriend(trip, 'f1')).toEqual({ refusal: 'Ann is still in 2 costs: Groceries and Kayak rental. Take Ann out of those first.' });
  expect(removeFriend(trip, 'f4')).toEqual({ refusal: 'Dee is still in 1 cost: Groceries. Take Dee out of that first.' });
  const onlyPaid = saveCost(tripWith('Ann', 'Bo', 'Cas', 'Dee'), { ...GROCERIES, paidBy: 'f4', joined: ['f1'] }).trip;
  expect(removeFriend(onlyPaid, 'f4')).toEqual({ refusal: 'Dee is still in 1 cost: Groceries. Take Dee out of that first.' });
});

test('with a cost the group keeps at least 3 friends', () => {
  const costFor = (trip) => saveCost(trip, { ...GROCERIES, paidBy: 'f1', joined: ['f1', 'f2'] }).trip;
  expect(removeFriend(costFor(tripWith('Ann', 'Bo', 'Cas')), 'f3')).toEqual({
    refusal: 'A trip with costs needs at least 3 friends. Add someone before removing Cas.',
  });
  expect(namesIn(removeFriend(costFor(tripWith('Ann', 'Bo', 'Cas', 'Dee')), 'f3').trip)).toEqual(['Ann', 'Bo', 'Dee']);
  expect(namesIn(removeFriend(tripWith('Ann', 'Bo', 'Cas'), 'f3').trip)).toEqual(['Ann', 'Bo']);
});
