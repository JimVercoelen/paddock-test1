import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import {
  addItem, changeItem, checkTrip, countDays, daysOf, formatDayWithYear, formatRange,
  itemsOn, keepChange, openTrip, removeItem, withDetails,
} from './trip.js';

const people = (...names) => names.map((name, index) => ({ id: `p${index + 1}`, name }));
const draft = (changes = {}) => ({
  name: 'Ardennes weekend', startsOn: '2027-03-12', endsOn: '2027-03-14', people: people('Anna', 'Bram', 'Daan'), ...changes,
});
const tripWith = (...days) => days.reduce((trip, day) => addItem(trip, day, `Plan for ${day}`), withDetails(null, draft()));

let stored;
beforeEach(() => {
  stored = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

test('a complete trip has nothing wrong, also when it lasts one day', () => {
  expect(checkTrip(draft())).toEqual({});
  expect(checkTrip(draft({ endsOn: '2027-03-12' }))).toEqual({});
});

test('a trip needs a name and both dates', () => {
  expect(checkTrip(draft({ name: '  ', startsOn: '', endsOn: '' }))).toEqual({
    name: 'Give the trip a name.', startsOn: 'Pick the first day.', endsOn: 'Pick the last day.',
  });
});

test('a year of more than four digits is not a date', () => {
  expect(checkTrip(draft({ endsOn: '12027-03-14' })).endsOn).toBe('Pick the last day.');
});

test('the last day cannot be before the first day', () => {
  expect(checkTrip(draft({ endsOn: '2027-03-11' }))).toEqual({ endsOn: 'The last day is before the first day.' });
});

test('a trip has 3 to 8 people, and empty new lines do not count', () => {
  expect(checkTrip(draft({ people: people('Anna', 'Bram', '') })).people).toBe('Add at least 3 people.');
  expect(checkTrip(draft({ people: people(...'ABCDEFGH') }))).toEqual({});
  expect(checkTrip(draft({ people: people(...'ABCDEFGHI') })).people).toBe('A trip has at most 8 people.');
});

test('two people cannot have the same name, whatever the capitals and spaces', () => {
  expect(checkTrip(draft({ people: people('Anna', 'Bram', ' anna ', 'Daan') }))).toEqual({
    person: { p3: 'anna is already on the list.' },
  });
});

test('emptying the name of someone on the trip is refused, not a silent removal', () => {
  const changed = draft({ people: people('', 'Bram', 'Daan', 'Emma') });
  expect(checkTrip(changed, tripWith()).person).toEqual({ p1: 'Fill in a name, or take this person off with ×.' });
});

test('new dates are refused while a day outside them has items, naming those days', () => {
  const trip = tripWith('2027-03-14', '2027-03-12', '2027-03-13', '2027-03-13');
  expect(checkTrip(draft({ endsOn: '2027-03-12' }), trip)).toEqual({
    endsOn: 'Sat 13 March and Sun 14 March still have something planned. Remove that first.',
  });
  expect(checkTrip(draft({ startsOn: '2027-03-13' }), trip)).toEqual({
    startsOn: 'Fri 12 March still has something planned. Remove that first.',
  });
  expect(checkTrip(draft({ startsOn: '2027-03-11', endsOn: '2027-03-15' }), trip)).toEqual({});
});

test('changing the details keeps the items and the costs, and trims names', () => {
  const trip = { ...tripWith('2027-03-12'), costs: [{ id: 'c1' }] };
  const changed = withDetails(trip, draft({ name: ' Hills ', people: people(' Anna', 'Bram', 'Daan', '') }));
  expect(changed).toMatchObject({ name: 'Hills', dayItems: trip.dayItems, costs: trip.costs });
  expect(changed.people).toEqual(people('Anna', 'Bram', 'Daan'));
});

test('the days run in date order, over a month end and a clock change', () => {
  expect(daysOf({ startsOn: '2027-03-27', endsOn: '2027-03-29' })).toEqual(['2027-03-27', '2027-03-28', '2027-03-29']);
  expect(daysOf({ startsOn: '2028-02-28', endsOn: '2028-03-01' })).toEqual(['2028-02-28', '2028-02-29', '2028-03-01']);
});

test('a very long trip gives only the days asked for', () => {
  const long = { startsOn: '0002-03-12', endsOn: '2027-03-14' };
  expect(countDays(long)).toBeGreaterThan(700_000);
  expect(daysOf(long, 0, 2)).toEqual(['0002-03-12', '0002-03-13']);
});

test('dates read short within a month and longer across months and years', () => {
  expect(formatRange('2027-03-12', '2027-03-14')).toBe('Fri 12 – Sun 14 March');
  expect(formatRange('2027-03-12', '2027-03-12')).toBe('Fri 12 March');
  expect(formatRange('2027-04-30', '2027-05-02')).toBe('Fri 30 April – Sun 2 May');
  expect(formatRange('2026-12-31', '2027-01-02')).toBe('Thu 31 December 2026 – Sat 2 January 2027');
  expect(formatDayWithYear('2027-03-12')).toBe('Fri 12 March 2027');
});

test('items are added, changed and removed on their own day', () => {
  let trip = addItem(tripWith('2027-03-12'), '2027-03-13', ' Campfire ');
  const [campfire] = itemsOn(trip, '2027-03-13');
  expect(campfire.text).toBe('Campfire');
  trip = changeItem(trip, campfire.id, 'Big campfire');
  expect(itemsOn(trip, '2027-03-13').map(({ text }) => text)).toEqual(['Big campfire']);
  trip = removeItem(trip, campfire.id);
  expect(itemsOn(trip, '2027-03-13')).toEqual([]);
  expect(itemsOn(trip, '2027-03-12')).toHaveLength(1);
});

test('an empty item is not added and does not empty an existing one', () => {
  const trip = tripWith('2027-03-12');
  expect(addItem(trip, '2027-03-12', '  ')).toBe(trip);
  expect(changeItem(trip, trip.dayItems[0].id, '')).toBe(trip);
});

test('a kept trip opens again unchanged', () => {
  const trip = keepChange(() => tripWith('2027-03-12'));
  expect(openTrip()).toEqual(trip);
});

test('a change starts from what another tab stored last', () => {
  const mine = keepChange(() => tripWith());
  keepChange((trip) => addItem(trip, '2027-03-12', 'From the other tab'));
  const result = keepChange((trip) => addItem(trip, '2027-03-13', 'From this tab'), mine);
  expect(result.dayItems.map(({ text }) => text)).toEqual(['From the other tab', 'From this tab']);
});

test('a browser that refuses to store says so, and broken data opens as no trip', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => '{"name":',
    setItem: () => { throw new Error('full'); },
  });
  expect(openTrip()).toBeNull();
  expect(keepChange(() => tripWith())).toBeNull();
});
