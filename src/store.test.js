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

test('adding, changing and removing a cost is saved', () => {
  const storage = fakeStorage();
  const store = createStore(storage);
  const trip = store.addTrip('Texel', names);
  const [anna, ben] = trip.people;
  const cost = { what: 'Cabin', amountCents: 24000, paidBy: anna.id, joinedBy: [anna.id, ben.id] };
  const saved = store.addCost(trip.id, cost);
  expect(createStore(storage).trip(trip.id).costs).toEqual([saved]);

  store.updateCost(trip.id, saved.id, { ...cost, amountCents: 25000 });
  expect(createStore(storage).trip(trip.id).costs).toEqual([{ ...saved, amountCents: 25000 }]);

  store.removeCost(trip.id, saved.id);
  expect(createStore(storage).trip(trip.id).costs).toEqual([]);
});

test('people can be added up to 8 and renamed', () => {
  const storage = fakeStorage();
  const store = createStore(storage);
  const trip = store.addTrip('Texel', names);
  for (const name of ['Dina', 'Eva', 'Finn', 'Gus', 'Hana', 'Iris']) store.addPerson(trip.id, name);
  store.renamePerson(trip.id, trip.people[0].id, 'Anne');
  expect(createStore(storage).trip(trip.id).people.map((p) => p.name))
    .toEqual(['Anne', 'Ben', 'Cas', 'Dina', 'Eva', 'Finn', 'Gus', 'Hana']);
});

test('someone is removed only without costs and while 3 people stay', () => {
  const storage = fakeStorage();
  const store = createStore(storage);
  const trip = store.addTrip('Texel', [...names, 'Dina', 'Eva']);
  const [anna, ben, cas, dina, eva] = trip.people;
  store.addCost(trip.id, { what: 'Cabin', amountCents: 100, paidBy: anna.id, joinedBy: [ben.id] });
  expect(store.removePerson(trip.id, anna.id)).toBe(false);
  expect(store.removePerson(trip.id, ben.id)).toBe(false);
  expect(store.removePerson(trip.id, cas.id)).toBe(true);
  expect(store.removePerson(trip.id, dina.id)).toBe(true);
  expect(store.removePerson(trip.id, eva.id)).toBe(false);
  expect(createStore(storage).trip(trip.id).people.map((p) => p.name)).toEqual(['Anna', 'Ben', 'Eva']);
});

test('leaves out a saved cost that cannot be read', () => {
  const good = { id: 'c1', what: 'Cabin', amountCents: 100, paidBy: 'p1', joinedBy: ['p1'] };
  const bad = [null, { ...good, amountCents: 1.5 }, { ...good, paidBy: 'gone' }, { ...good, joinedBy: [] }];
  const trip = { id: 't1', name: 'Texel', people: [{ id: 'p1', name: 'Anna' }], costs: [...bad, good] };
  const value = JSON.stringify({ version: 1, trips: [trip] });
  expect(loadTrips(fakeStorage({ [storageKey]: value }))[0].costs).toEqual([good]);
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
