import { expect, test } from 'vitest';
import { createStore, loadTrips, storageKey } from './store.js';

const fakeStorage = (initial = {}) => {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  };
};

const names = ['Anna', 'Ben', 'Cas'];

test('starts empty when nothing is saved', () => {
  expect(loadTrips(fakeStorage())).toEqual([]);
});

test.each([
  ['not JSON', '{oops'],
  ['null', 'null'],
  ['another version', JSON.stringify({ version: 2, trips: [] })],
  ['trips that are no list', JSON.stringify({ version: 1, trips: 'x' })],
])('starts empty when the saved value is %s', (_, value) => {
  expect(loadTrips(fakeStorage({ [storageKey]: value }))).toEqual([]);
});

test('starts empty when the storage cannot be read', () => {
  const storage = { getItem: () => { throw new Error('blocked'); } };
  expect(loadTrips(storage)).toEqual([]);
});

test('leaves out a broken trip and keeps the others', () => {
  const good = { id: 't1', name: 'Texel', people: [{ id: 'p1', name: 'Anna' }], costs: [] };
  const noName = { ...good, id: 't3', name: ' ' };
  const nobody = { ...good, id: 't4', people: [{ id: 'p2', name: '' }] };
  const value = JSON.stringify({ version: 1, trips: [null, { id: 't2' }, noName, nobody, good] });
  expect(loadTrips(fakeStorage({ [storageKey]: value }))).toEqual([good]);
});

test('a new trip is still there for the next visit, newest first', () => {
  const storage = fakeStorage();
  const store = createStore(storage);
  store.addTrip('Texel', names);
  store.addTrip('Ardennes', names);
  const again = createStore(storage).trips();
  expect(again.map((t) => t.name)).toEqual(['Ardennes', 'Texel']);
  expect(again[0].people.map((p) => p.name)).toEqual(names);
  expect(again[0].costs).toEqual([]);
});

test('renaming and deleting are saved', () => {
  const storage = fakeStorage();
  const store = createStore(storage);
  const texel = store.addTrip('Texel', names);
  const ardennes = store.addTrip('Ardennes', names);
  store.renameTrip(texel.id, 'Vlieland');
  store.deleteTrip(ardennes.id);
  expect(createStore(storage).trips().map((t) => t.name)).toEqual(['Vlieland']);
});
