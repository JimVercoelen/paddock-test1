import { expect, test } from 'vitest';
import { STORAGE_KEY, loadTrips, parseSaved, saveTrips } from './store.js';

const memory = () => {
  const items = new Map();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  };
};

const trip = { id: 't1', name: 'Ardennes', people: [{ id: 'p1', name: 'Anna' }], costs: [] };

test('nothing saved yet is an empty list', () => {
  expect(loadTrips(memory())).toEqual({ ok: true, trips: [] });
});

test('saved trips come back as they were', () => {
  const storage = memory();
  saveTrips(storage, [trip]);
  expect(loadTrips(storage)).toEqual({ ok: true, trips: [trip] });
  expect(JSON.parse(storage.getItem(STORAGE_KEY)).version).toBe(1);
});

test.each([
  ['text that is not JSON', 'not json {'],
  ['a newer version', JSON.stringify({ version: 2, trips: [] })],
  ['no list of trips', JSON.stringify({ version: 1 })],
  ['a trip without people', JSON.stringify({ version: 1, trips: [{ id: 't1', name: 'A', costs: [] }] })],
  ['a person without a name', JSON.stringify({ version: 1, trips: [{ ...trip, people: [{ id: 'p1' }] }] })],
  ['a cost that is not a record', JSON.stringify({ version: 1, trips: [{ ...trip, costs: [null] }] })],
])('%s is unreadable', (_, raw) => {
  expect(parseSaved(raw)).toEqual({ ok: false });
});

test('storage that refuses to be read is unreadable', () => {
  const blocked = {
    getItem: () => {
      throw new Error('blocked');
    },
  };
  expect(loadTrips(blocked)).toEqual({ ok: false });
});
