import { expect, test } from 'vitest';
import { loadTrip, saveTrip, TRIP_KEY } from './store.js';

const TRIP = { name: 'Ardennes weekend', friends: [{ id: 'f1', name: 'Ann' }, { id: 'f2', name: '<b>Bo</b> & Co' }] };

const storageWith = (kept) => {
  const items = new Map(kept === undefined ? [] : [[TRIP_KEY, kept]]);
  const storage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: (key) => items.delete(key),
  };
  return () => storage;
};
const blocked = () => {
  throw new Error('storage is blocked');
};

test('a kept trip comes back as it was', () => {
  const storage = storageWith();
  expect(saveTrip(TRIP, storage)).toBe(true);
  expect(loadTrip(storage)).toEqual(TRIP);
});

test('nothing kept gives no trip', () => {
  expect(loadTrip(storageWith())).toBe(null);
});

test('saving no trip erases the kept one', () => {
  const storage = storageWith(JSON.stringify(TRIP));
  expect(saveTrip(null, storage)).toBe(true);
  expect(loadTrip(storage)).toBe(null);
});

test.each([
  '{"name":"Arden',
  '',
  'null',
  '42',
  '[]',
  '{"friends":[]}',
  '{"name":" ","friends":[]}',
  '{"name":"Eifel"}',
  '{"name":"Eifel","friends":{}}',
  '{"name":"Eifel","friends":[null]}',
  '{"name":"Eifel","friends":[{"id":"f1"}]}',
  '{"name":"Eifel","friends":[{"id":1,"name":"Ann"}]}',
])('kept text that is no trip gives no trip: %s', (kept) => {
  expect(loadTrip(storageWith(kept))).toBe(null);
});

test('a browser that blocks storage gives no trip and says it kept nothing', () => {
  expect(loadTrip(blocked)).toBe(null);
  expect(saveTrip(TRIP, blocked)).toBe(false);
});
