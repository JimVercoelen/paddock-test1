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

// ---- TRP-4: costs ----
import {
  COST_MESSAGES, parseAmount, formatAmount, amountInput, validateCost,
  addCost, updateCost, removeCost, costsNewestFirst, tripTotal,
} from '../js/trip.js';

const draft = (o = {}) => ({ what: 'Dinner', amount: '12,50', paidBy: 'p0', joined: ['p0', 'p1'], ...o });

// Requirement 2: "12,50" and "12.50" both mean €12.50
test('reads amounts as typed on a phone', () => {
  for (const t of ['12,50', '12.50', '12.5', '€ 12.50', ' 12,50 ']) assert.deepEqual(parseAmount(t), { cents: 1250 }, t);
  assert.deepEqual(parseAmount('12'), { cents: 1200 });
  assert.deepEqual(parseAmount('.5'), { cents: 50 });
});

test('refuses amounts it cannot read', () => {
  for (const t of ['12,505', '1.234,50', 'abc', '1,2,3', '.', '€']) assert.equal(parseAmount(t).error, t === '€' ? 'empty' : 'unreadable', t);
  assert.equal(parseAmount('').error, 'empty');
  assert.equal(parseAmount(null).error, 'empty');
});

test('refuses zero or less', () => {
  for (const t of ['0', '0.00', '-5']) assert.equal(parseAmount(t).error, 'notPositive', t);
});

test('formats and re-reads amounts', () => {
  assert.equal(formatAmount(1250), '€12.50');
  assert.equal(formatAmount(5), '€0.05');
  assert.equal(formatAmount(123456), '€1,234.56');
  assert.equal(amountInput(1250), '12.50');
  assert.equal(amountInput(5), '0.05');
  assert.deepEqual(parseAmount(amountInput(1999)), { cents: 1999 });
});

// Requirement 1, 3: the form's rules
test('accepts a good cost, joined in the trip order', () => {
  const r = validateCost(draft({ what: '  Dinner ', joined: ['p1', 'p0'] }), goodTrip());
  assert.equal(r.ok, true);
  assert.deepEqual(r.cost, { what: 'Dinner', cents: 1250, paidBy: 'p0', joined: ['p0', 'p1'] });
});

test('refuses each missing field with the design message', () => {
  const t = goodTrip();
  assert.equal(validateCost(draft({ what: ' ' }), t).errors.what, COST_MESSAGES.noWhat);
  assert.equal(validateCost(draft({ amount: '' }), t).errors.amount, COST_MESSAGES.noAmount);
  assert.equal(validateCost(draft({ amount: '0' }), t).errors.amount, COST_MESSAGES.noAmount);
  assert.equal(validateCost(draft({ amount: '12,505' }), t).errors.amount, COST_MESSAGES.badAmount);
  assert.equal(validateCost(draft({ paidBy: '' }), t).errors.paidBy, COST_MESSAGES.noPayer);
  assert.equal(validateCost(draft({ paidBy: 'nobody' }), t).errors.paidBy, COST_MESSAGES.noPayer);
  assert.equal(validateCost(draft({ joined: [] }), t).errors.joined, COST_MESSAGES.noJoined);
  assert.equal(validateCost(draft({ joined: ['gone'] }), t).errors.joined, COST_MESSAGES.noJoined);
});

test('reports every refusal at once', () => {
  const r = validateCost({ what: '', amount: '', paidBy: '', joined: [] }, goodTrip());
  assert.deepEqual(Object.keys(r.errors).sort(), ['amount', 'joined', 'paidBy', 'what']);
});

// Requirements 4, 5, 6: list, change, remove
test('adds, changes and removes costs without touching the old trip', () => {
  const t0 = goodTrip();
  const c = validateCost(draft(), t0).cost;
  const t1 = addCost(t0, c, 'c1');
  const t2 = addCost(t1, { ...c, what: 'Fuel', cents: 3000 }, 'c2');
  assert.equal(t0.costs.length, 0);
  assert.deepEqual(costsNewestFirst(t2).map((x) => x.id), ['c2', 'c1']);
  assert.equal(tripTotal(t2), 4250);

  const t3 = updateCost(t2, 'c1', { ...c, cents: 2000 });
  assert.deepEqual(t3.costs.map((x) => x.id), ['c1', 'c2']);
  assert.equal(tripTotal(t3), 5000);
  assert.equal(t2.costs[0].cents, 1250);

  const t4 = removeCost(t3, 'c1');
  assert.deepEqual(t4.costs.map((x) => x.id), ['c2']);
  assert.equal(removeCost(t4, 'c1').costs.length, 1);
});

test('changing a cost removed elsewhere throws', () => {
  assert.throws(() => updateCost(goodTrip(), 'nope', {}), /gone/);
});

test('total and list cope with no trip or no costs', () => {
  assert.equal(tripTotal(goodTrip()), 0);
  assert.equal(tripTotal(null), 0);
  assert.deepEqual(costsNewestFirst(null), []);
});

// Requirement 6: saved straight away
test('a trip with costs reads back the same', () => {
  const s = memory();
  const t = addCost(goodTrip(), validateCost(draft(), goodTrip()).cost, 'c1');
  saveTrip(s, t);
  assert.deepEqual(loadTrip(s), t);
});
