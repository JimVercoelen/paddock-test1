import { describe, expect, test } from 'vitest';
import { buildTrip, checkTrip, formatDates, formatDay, isValid } from './trip.js';

const people = (...names) => names.map((name) => ({ name }));
const draft = (changes) => ({
  name: 'Ardennes weekend',
  start: '2026-12-11',
  end: '2026-12-13',
  people: people('Sam', 'Noor', 'Lotte'),
  ...changes,
});

describe('checkTrip', () => {
  test('accepts a complete trip', () => {
    expect(checkTrip(draft())).toEqual({});
    expect(isValid(checkTrip(draft()))).toBe(true);
  });

  test('accepts a trip of one day', () => {
    expect(checkTrip(draft({ end: '2026-12-11' }))).toEqual({});
  });

  test('needs a name', () => {
    expect(checkTrip(draft({ name: '  ' }))).toEqual({ name: 'Give the trip a name.' });
  });

  test('needs both dates, and dates that exist', () => {
    const errors = { start: 'Pick a start date.', end: 'Pick an end date.' };
    expect(checkTrip(draft({ start: '', end: '' }))).toEqual(errors);
    expect(checkTrip(draft({ start: '2026-02-31', end: '2026-13-01' }))).toEqual(errors);
  });

  test('refuses an end before the start', () => {
    expect(checkTrip(draft({ end: '2026-12-10' }))).toEqual({ end: "The trip can't end before it starts." });
  });

  test('needs 3 to 8 people', () => {
    const names = ['Sam', 'Noor', 'Lotte', 'Daan', 'Mila', 'Finn', 'Tess', 'Bram', 'Saar'];
    expect(checkTrip(draft({ people: people(...names.slice(0, 2)) }))).toEqual({ count: 'Add at least 3 people.' });
    expect(checkTrip(draft({ people: people(...names.slice(0, 8)) }))).toEqual({});
    expect(checkTrip(draft({ people: people(...names) }))).toEqual({ count: 'A trip has at most 8 people.' });
  });

  test('needs a name for every person', () => {
    expect(checkTrip(draft({ people: people('Sam', ' ', 'Lotte') }))).toEqual({
      people: [undefined, 'Give this person a name.', undefined],
    });
  });

  test('refuses the same name twice, whatever its capitals and spaces', () => {
    expect(checkTrip(draft({ people: people('Sam', 'Noor', ' sam ') }))).toEqual({
      people: [undefined, undefined, 'There is already someone called Sam.'],
    });
  });
});

describe('buildTrip', () => {
  test('makes a trip with tidy names, an id per person and no costs', () => {
    expect(buildTrip(draft({ name: ' Ardennes   weekend ' }))).toEqual({
      name: 'Ardennes weekend',
      start: '2026-12-11',
      end: '2026-12-13',
      people: [
        { id: 1, name: 'Sam' },
        { id: 2, name: 'Noor' },
        { id: 3, name: 'Lotte' },
      ],
      costs: [],
    });
  });

  test('keeps ids and costs when the trip changes, and gives a new person a new id', () => {
    const kept = { ...buildTrip(draft()), costs: [{ paidBy: 1 }] };
    const changed = buildTrip(draft({ people: [{ id: 1, name: 'Samira' }, { id: 2, name: 'Noor' }, { name: 'Daan' }] }), kept);
    expect(changed.people).toEqual([
      { id: 1, name: 'Samira' },
      { id: 2, name: 'Noor' },
      { id: 4, name: 'Daan' },
    ]);
    expect(changed.costs).toEqual([{ paidBy: 1 }]);
  });
});

test('formatDay writes one day', () => {
  expect(formatDay('2026-12-11')).toBe('Fri 11 Dec 2026');
});

test.each([
  ['2026-12-11', '2026-12-13', 'Fri 11 – Sun 13 Dec 2026'],
  ['2026-12-11', '2026-12-11', 'Fri 11 Dec 2026'],
  ['2026-10-30', '2026-11-01', 'Fri 30 Oct – Sun 1 Nov 2026'],
  ['2026-12-31', '2027-01-02', 'Thu 31 Dec 2026 – Sat 2 Jan 2027'],
])('formatDates writes %s to %s', (start, end, text) => {
  expect(formatDates(start, end)).toBe(text);
});
