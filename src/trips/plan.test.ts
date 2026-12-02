import { describe, expect, it } from 'vitest';
import {
  addPlanItem,
  deletePlanItem,
  formatDateRange,
  formatDayLong,
  formatDayShort,
  groupPlanItems,
  isDay,
  MAX_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_TRIP_DAYS,
  planItemError,
  setTripDates,
  tripDatesError,
  tripDays,
  updatePlanItem,
  type PlanItemInput,
} from './plan';
import { createTrip, type Result } from './trips';
import type { PlanItem, Trip } from './types';

function ok(result: Result): Trip {
  if (!result.ok) throw new Error(result.error);
  return result.trip;
}

function emptyTrip(): Trip {
  return createTrip('Ardennes weekend', new Date('2026-06-01T10:00:00Z'), 'trip-1');
}

function input(title: string, extra: Partial<PlanItemInput> = {}): PlanItemInput {
  return { kind: 'place', title, day: null, note: '', ...extra };
}

function item(id: string, day: string | null, title = id): PlanItem {
  return { id, kind: 'activity', title, day, note: '' };
}

describe('trip dates', () => {
  // Requirement 1
  it('saves a start and end date', () => {
    const trip = ok(setTripDates(emptyTrip(), '2026-06-12', '2026-06-14'));
    expect(trip.startDate).toBe('2026-06-12');
    expect(trip.endDate).toBe('2026-06-14');
  });

  // Requirement 1
  it('refuses an end before the start and keeps the old dates', () => {
    const trip = emptyTrip();
    expect(setTripDates(trip, '2026-06-14', '2026-06-12')).toEqual({
      ok: false,
      error: 'The trip can’t end before it starts.',
    });
    expect(tripDatesError('2026-06-14', '2026-06-13')).toBe('The trip can’t end before it starts.');
  });

  it('allows a one-day trip and a trip across the new year', () => {
    expect(tripDatesError('2026-06-12', '2026-06-12')).toBeNull();
    expect(tripDatesError('2026-12-30', '2027-01-02')).toBeNull();
  });

  it('lets either date stay empty, and clears a date that is emptied', () => {
    expect(tripDatesError('2026-06-12', '')).toBeNull();
    expect(tripDatesError(null, '2026-06-14')).toBeNull();
    const set = ok(setTripDates(emptyTrip(), '2026-06-12', '2026-06-14'));
    const cleared = ok(setTripDates(set, '2026-06-12', '  '));
    expect(cleared.startDate).toBe('2026-06-12');
    expect(cleared.endDate).toBeNull();
  });

  it.each(['12-06-2026', '2026-02-30', '2026-13-01', 'tomorrow'])(
    'refuses %j as a date',
    (value) => {
      expect(isDay(value)).toBe(false);
      expect(tripDatesError(value, null)).toBe('Pick a date from the calendar.');
    },
  );

  it('lists every day of the trip, also across a month end', () => {
    expect(tripDays({ startDate: '2026-06-30', endDate: '2026-07-02' })).toEqual([
      '2026-06-30',
      '2026-07-01',
      '2026-07-02',
    ]);
    expect(tripDays({ startDate: '2026-06-12', endDate: '2026-06-12' })).toEqual(['2026-06-12']);
  });

  it('lists no days until both dates are set, or when they are the wrong way round', () => {
    expect(tripDays({ startDate: null, endDate: null })).toEqual([]);
    expect(tripDays({ startDate: '2026-06-12', endDate: null })).toEqual([]);
    expect(tripDays({ startDate: '2026-06-14', endDate: '2026-06-12' })).toEqual([]);
  });

  it('refuses a trip longer than a year, such as a half-typed year', () => {
    expect(tripDatesError('2026-01-01', '2027-01-01')).toBeNull();
    expect(tripDatesError('2026-01-01', '2027-01-02')).toBe('A trip can last a year at most.');
    expect(tripDatesError('0202-06-12', '2026-06-14')).toBe('A trip can last a year at most.');
  });

  it('never lists more than a year of days, even from older saved dates', () => {
    expect(tripDays({ startDate: '0202-06-12', endDate: '9999-12-31' })).toHaveLength(
      MAX_TRIP_DAYS,
    );
  });

  it('lists the days of a trip over a clock change without skipping or repeating one', () => {
    const days = tripDays({ startDate: '2026-03-28', endDate: '2026-03-30' });
    expect(days).toEqual(['2026-03-28', '2026-03-29', '2026-03-30']);
  });
});

describe('showing days', () => {
  it('shows a day short and long', () => {
    expect(formatDayShort('2026-06-13')).toBe('Sat 13');
    expect(formatDayLong('2026-06-13')).toBe('Sat 13 Jun');
  });

  it.each([
    [null, null, 'No dates yet'],
    ['2026-06-12', null, 'No dates yet'],
    ['2026-06-12', '2026-06-14', 'Fri 12 Jun – Sun 14 Jun 2026'],
    ['2026-06-12', '2026-06-12', 'Fri 12 Jun 2026'],
    ['2026-12-30', '2027-01-02', 'Wed 30 Dec 2026 – Sat 2 Jan 2027'],
  ])('shows %s to %s as %j', (startDate, endDate, text) => {
    expect(formatDateRange({ startDate, endDate })).toBe(text);
  });
});

describe('plan items', () => {
  // Requirement 2
  it('adds a place with a clean title, day and note', () => {
    const trip = ok(
      addPlanItem(
        emptyTrip(),
        input('  Château de   La Roche ', { day: '2026-06-13', note: ' Book tickets ' }),
        'i1',
      ),
    );
    expect(trip.planItems).toEqual([
      {
        id: 'i1',
        kind: 'place',
        title: 'Château de La Roche',
        day: '2026-06-13',
        note: 'Book tickets',
      },
    ]);
  });

  // Requirement 2
  it('adds an activity without a day', () => {
    const trip = ok(
      addPlanItem(emptyTrip(), input('Kayak the Ourthe', { kind: 'activity' }), 'i1'),
    );
    expect(trip.planItems[0]).toMatchObject({ kind: 'activity', day: null, note: '' });
  });

  // Requirement 2
  it('edits an item and leaves the others as they were', () => {
    let trip = ok(addPlanItem(emptyTrip(), input('Cabin'), 'i1'));
    trip = ok(addPlanItem(trip, input('Kayak'), 'i2'));
    const edited = ok(
      updatePlanItem(trip, 'i1', input('Cabin in Durbuy', { kind: 'activity', day: '2026-06-12' })),
    );
    expect(edited.planItems).toEqual([
      { id: 'i1', kind: 'activity', title: 'Cabin in Durbuy', day: '2026-06-12', note: '' },
      trip.planItems[1],
    ]);
  });

  it('refuses to edit an item that is gone', () => {
    expect(updatePlanItem(emptyTrip(), 'nope', input('Cabin'))).toEqual({
      ok: false,
      error: 'This item is no longer in the plan.',
    });
  });

  it('refuses an edit that makes the item invalid', () => {
    const trip = ok(addPlanItem(emptyTrip(), input('Cabin'), 'i1'));
    expect(updatePlanItem(trip, 'i1', input(' '))).toEqual({
      ok: false,
      error: 'Say what it is first.',
    });
  });

  // Requirement 2
  it('deletes only the chosen item', () => {
    let trip = ok(addPlanItem(emptyTrip(), input('Cabin'), 'i1'));
    trip = ok(addPlanItem(trip, input('Kayak'), 'i2'));
    expect(deletePlanItem(trip, 'i1').planItems.map((i) => i.id)).toEqual(['i2']);
    expect(deletePlanItem(trip, 'missing').planItems).toHaveLength(2);
  });

  it('refuses a blank title', () => {
    expect(planItemError(input('   '))).toBe('Say what it is first.');
    expect(addPlanItem(emptyTrip(), input('')).ok).toBe(false);
  });

  it(`refuses a title over ${MAX_TITLE_LENGTH} and a note over ${MAX_NOTE_LENGTH} characters`, () => {
    expect(planItemError(input('x'.repeat(MAX_TITLE_LENGTH)))).toBeNull();
    expect(planItemError(input('x'.repeat(MAX_TITLE_LENGTH + 1)))).toMatch(
      /100 characters or fewer/,
    );
    expect(planItemError(input('Cabin', { note: 'x'.repeat(MAX_NOTE_LENGTH) }))).toBeNull();
    expect(planItemError(input('Cabin', { note: 'x'.repeat(MAX_NOTE_LENGTH + 1) }))).toMatch(
      /note to 200 characters or fewer/,
    );
  });

  it('refuses a day that is not a real day', () => {
    expect(planItemError(input('Cabin', { day: '2026-02-30' }))).toBe('Pick a day from the list.');
  });
});

describe('grouping by day', () => {
  // Requirement 3
  it('groups by day, earliest first, with "No day yet" last', () => {
    const groups = groupPlanItems([
      item('a', null),
      item('b', '2026-06-13'),
      item('c', '2026-06-12'),
      item('d', null),
      item('e', '2026-06-13'),
    ]);
    expect(groups.map((g) => [g.day, g.items.map((i) => i.id)])).toEqual([
      ['2026-06-12', ['c']],
      ['2026-06-13', ['b', 'e']],
      [null, ['a', 'd']],
    ]);
  });

  // Requirement 3
  it('sorts days across a month and year end', () => {
    const groups = groupPlanItems([item('a', '2027-01-01'), item('b', '2026-12-31')]);
    expect(groups.map((g) => g.day)).toEqual(['2026-12-31', '2027-01-01']);
  });

  it('has no "No day yet" group when every item has a day, and no groups when empty', () => {
    expect(groupPlanItems([item('a', '2026-06-12')]).map((g) => g.day)).toEqual(['2026-06-12']);
    expect(groupPlanItems([])).toEqual([]);
  });
});
