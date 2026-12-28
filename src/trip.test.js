import { expect, test } from 'vitest';
import { addFriend, eraseWarning, groupHint, isFull, removeFriend, renameTrip, startTrip } from './trip.js';

const tripWith = (...names) =>
  names.reduce((trip, name) => addFriend(trip, name).trip, startTrip('Ardennes weekend').trip);
const namesIn = (trip) => trip.friends.map(({ name }) => name);
const EIGHT = ['Ann', 'Bo', 'Cas', 'Dee', 'Eli', 'Fenna', 'Gijs', 'Hana'];

test('a trip starts with its name and no friends', () => {
  expect(startTrip('  Ardennes weekend ')).toEqual({ trip: { name: 'Ardennes weekend', friends: [] } });
});

test('a trip without a name is refused, new or renamed', () => {
  expect(startTrip('  ')).toEqual({ refusal: 'Type a name first.' });
  expect(renameTrip(tripWith('Ann'), '')).toEqual({ refusal: 'Type a name first.' });
});

test('renaming keeps everything else in the trip', () => {
  const trip = { ...tripWith('Ann', 'Bo'), costs: ['kept'] };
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
