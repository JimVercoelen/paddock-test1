import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { TRIP_KEY, loadTrip, saveTrip } from './store.js';

const trip = {
  name: 'Ardennes weekend',
  start: '2026-12-11',
  end: '2026-12-13',
  people: [
    { id: 1, name: 'Sam' },
    { id: 2, name: 'Noor' },
    { id: 3, name: 'Lotte' },
  ],
  costs: [{ id: 1, what: 'Cabin', cents: 48000, paidBy: 2, joined: [1, 3] }],
};

let kept;

beforeEach(() => {
  kept = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => kept.set(key, value),
  });
});

afterEach(() => vi.unstubAllGlobals());

test('nothing kept yet', () => {
  expect(loadTrip()).toEqual({ status: 'none' });
});

test('a saved trip comes back the same', () => {
  expect(saveTrip(trip)).toBe(true);
  expect(loadTrip()).toEqual({ status: 'kept', trip });
});

test('a trip kept before it had costs still opens', () => {
  const before = { ...trip, costs: [] };
  saveTrip(before);
  expect(loadTrip()).toEqual({ status: 'kept', trip: before });
});

test.each([
  ['nothing', ''],
  ['broken text', '{"name":'],
  ['null', 'null'],
  ['no people', JSON.stringify({ ...trip, people: undefined })],
  ['a person without a name', JSON.stringify({ ...trip, people: [...trip.people, { id: 4 }] })],
  ['a rule broken', JSON.stringify({ ...trip, end: '2026-12-10' })],
  ['two people with one id', JSON.stringify({ ...trip, people: trip.people.map((p) => ({ ...p, id: 1 })) })],
  ['no costs list', JSON.stringify({ ...trip, costs: undefined })],
  ['a cost without a description', JSON.stringify({ ...trip, costs: [{ ...trip.costs[0], what: undefined }] })],
  ['a cost of someone unknown', JSON.stringify({ ...trip, costs: [{ ...trip.costs[0], paidBy: 9 }] })],
])('a kept trip with %s is unreadable', (_, text) => {
  kept.set(TRIP_KEY, text);
  expect(loadTrip()).toEqual({ status: 'unreadable' });
});

test('a browser that blocks storage has no trip, and saving says it failed', () => {
  const blocked = () => {
    throw new Error('blocked');
  };
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
  expect(loadTrip()).toEqual({ status: 'none' });
  expect(saveTrip(trip)).toBe(false);
});
