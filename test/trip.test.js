import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY, MESSAGES, validateDraft, lockedPeople, applyDraft,
  loadTrip, saveTrip, clearTrip,
} from '../js/trip.js';

const people = (...names) => names.map((n, i) => ({ id: `p${i}`, name: n }));
const memory = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
  };
};
const goodTrip = () => ({
  version: 1, name: 'Lake weekend', people: people('Sam', 'Alex', 'Kim'), costs: [],
});

// Requirement 2: a name and 3 to 8 different people
test('accepts a name and 3 people', () => {
  const r = validateDraft({ name: ' Lake  weekend ', people: people('Sam', 'Alex', 'Kim') });
  assert.equal(r.ok, true);
  assert.equal(r.trip.name, 'Lake weekend');
  assert.equal(r.trip.people.length, 3);
});

test('refuses an empty trip name', () => {
  const r = validateDraft({ name: '  ', people: people('Sam', 'Alex', 'Kim') });
  assert.equal(r.ok, false);
  assert.equal(r.errors.name, MESSAGES.noName);
});

test('refuses fewer than 3 people, ignoring blank rows', () => {
  const r = validateDraft({ name: 'T', people: people('Sam', 'Alex', '', '  ') });
  assert.equal(r.errors.people, MESSAGES.tooFew);
});

test('accepts 8 people and refuses 9', () => {
  const eight = people('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h');
  assert.equal(validateDraft({ name: 'T', people: eight }).ok, true);
  const nine = [...eight, { id: 'x', name: 'i' }];
  assert.equal(validateDraft({ name: 'T', people: nine }).errors.people, MESSAGES.max);
});

test('refuses the same name twice, ignoring case', () => {
  const r = validateDraft({ name: 'T', people: people('Sam', 'Alex', 'sam') });
  assert.equal(r.ok, false);
  assert.equal(r.errors.people, 'Two people are called Sam. Change one name.');
  assert.deepEqual(r.errors.refusedIds, ['p0', 'p2']);
});

test('refuses emptying the name of a person used in a cost', () => {
  const r = validateDraft({ name: 'T', people: people('', 'Alex', 'Kim', 'Lee') }, new Set(['p0']));
  assert.equal(r.ok, false);
  assert.equal(r.errors.people, MESSAGES.locked);
  assert.deepEqual(r.errors.refusedIds, ['p0']);
  // Not used in a cost: an emptied row is simply left out.
  assert.equal(validateDraft({ name: 'T', people: people('', 'Alex', 'Kim', 'Lee') }).ok, true);
});

test('applyDraft copes with a cost that has no joiners list', () => {
  const trip = { ...goodTrip(), costs: [{ id: 'c1', paidBy: 'p0' }] };
  const next = applyDraft(trip, validateDraft({ name: 'T', people: people('Sam', 'Alex', 'Kim') }).trip);
  assert.deepEqual(next.costs[0].joined, []);
});

// Requirement 4: people used in a cost can't be removed
test('lockedPeople lists payers and joiners', () => {
  const trip = { ...goodTrip(), costs: [{ paidBy: 'p0', joined: ['p1'] }] };
  assert.deepEqual([...lockedPeople(trip)].sort(), ['p0', 'p1']);
  assert.equal(lockedPeople(goodTrip()).size, 0);
  assert.equal(lockedPeople(null).size, 0);
});

test('applyDraft refuses to drop a person a cost uses', () => {
  const trip = { ...goodTrip(), costs: [{ id: 'c1', paidBy: 'p0', joined: ['p0', 'p1'] }] };
  const checked = validateDraft({ name: 'T', people: people('Sam', 'x', 'y').filter((p) => p.id !== 'p1') .concat([{ id: 'p9', name: 'Zed' }]) }).trip;
  assert.throws(() => applyDraft(trip, checked), /cannot be removed/);
});

// Requirement 3: rename and add
test('applyDraft renames, adds and keeps costs', () => {
  const trip = { ...goodTrip(), costs: [{ id: 'c1', paidBy: 'p0', joined: ['p0', 'p1'] }] };
  const draft = {
    name: 'Renamed',
    people: [...people('Samuel', 'Alex', 'Kim'), { id: 'p3', name: 'Lee' }],
  };
  const next = applyDraft(trip, validateDraft(draft).trip);
  assert.equal(next.name, 'Renamed');
  assert.equal(next.people.length, 4);
  assert.equal(next.people[0].name, 'Samuel');
  assert.equal(next.costs.length, 1);
  assert.notEqual(next.costs[0].joined, trip.costs[0].joined);
});

test('applyDraft starts a trip with no costs', () => {
  const next = applyDraft(null, validateDraft({ name: 'T', people: people('a', 'b', 'c') }).trip);
  assert.deepEqual(next.costs, []);
  assert.equal(next.version, 1);
});

// Requirements 1, 5, 7: saving, reading, clearing
test('no saved trip reads as null', () => {
  assert.equal(loadTrip(memory()), null);
});

test('a saved trip reads back the same', () => {
  const s = memory();
  const trip = goodTrip();
  assert.equal(saveTrip(s, trip), true);
  assert.deepEqual(loadTrip(s), trip);
});

test('clearing removes the saved trip', () => {
  const s = memory();
  saveTrip(s, goodTrip());
  clearTrip(s);
  assert.equal(loadTrip(s), null);
});

test('unreadable or invalid saved data reads as null', () => {
  for (const raw of ['{oops', '"text"', '{}', JSON.stringify({ ...goodTrip(), people: people('a', 'b') }),
    JSON.stringify({ ...goodTrip(), name: ' ' }), JSON.stringify({ ...goodTrip(), costs: 'no' })]) {
    const s = memory();
    s.setItem(STORAGE_KEY, raw);
    assert.equal(loadTrip(s), null, raw);
  }
});

test('a browser that refuses storage does not crash', () => {
  const broken = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('full'); },
    removeItem() { throw new Error('denied'); },
  };
  assert.equal(loadTrip(broken), null);
  assert.equal(saveTrip(broken, goodTrip()), false);
  assert.doesNotThrow(() => clearTrip(broken));
});
