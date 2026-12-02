import { describe, expect, it } from 'vitest';
import {
  addPerson,
  createTrip,
  formatTripDates,
  MAX_PEOPLE,
  nextColor,
  removeBlocker,
  removePerson,
  renamePerson,
  renameTrip,
  tripInitials,
  tripNameError,
  tripTotalCents,
  type Result,
} from './trips';
import type { Cost, Trip } from './types';

function ok(result: Result): Trip {
  if (!result.ok) throw new Error(result.error);
  return result.trip;
}

function withPeople(names: string[]): Trip {
  return names.reduce(
    (trip, name, i) => ok(addPerson(trip, name, `p${i}`)),
    createTrip('Ardennes weekend', new Date('2026-06-01T10:00:00Z'), 'trip-1'),
  );
}

function cost(id: string, paidBy: string, joinedBy: string[], amountCents = 3000): Cost {
  return { id, what: 'Groceries', amountCents, paidBy, joinedBy, date: '2026-06-12' };
}

describe('createTrip', () => {
  it('starts an empty trip with a clean name', () => {
    const trip = createTrip('  Ardennes   weekend ', new Date('2026-06-01T10:00:00Z'), 'id-1');
    expect(trip).toEqual({
      id: 'id-1',
      name: 'Ardennes weekend',
      currency: 'EUR',
      startDate: null,
      endDate: null,
      people: [],
      planItems: [],
      costs: [],
      paybacks: [],
      createdAt: '2026-06-01T10:00:00.000Z',
    });
  });

  // Requirement 2
  it('always uses euro', () => {
    expect(createTrip('Texel').currency).toBe('EUR');
  });

  it('gives every trip its own id', () => {
    expect(createTrip('A').id).not.toBe(createTrip('A').id);
  });
});

describe('trip names', () => {
  it('refuses an empty or blank name', () => {
    expect(tripNameError('')).toBe('Give the trip a name.');
    expect(tripNameError('   ')).toBe('Give the trip a name.');
  });

  it('refuses a name over 60 characters', () => {
    expect(tripNameError('x'.repeat(60))).toBeNull();
    expect(tripNameError('x'.repeat(61))).toMatch(/60 characters or fewer/);
  });

  it('renames a trip and keeps the rest', () => {
    const trip = withPeople(['Sanne']);
    const renamed = ok(renameTrip(trip, ' Texel '));
    expect(renamed.name).toBe('Texel');
    expect(renamed.people).toBe(trip.people);
  });

  it('refuses to rename to a blank name', () => {
    expect(renameTrip(withPeople([]), ' ')).toEqual({ ok: false, error: 'Give the trip a name.' });
  });
});

describe('people', () => {
  it('adds people in order, each with their own colour', () => {
    const trip = withPeople(['Sanne', 'Daan', 'Noor']);
    expect(trip.people.map((p) => [p.name, p.color])).toEqual([
      ['Sanne', 0],
      ['Daan', 1],
      ['Noor', 2],
    ]);
  });

  // Requirement 3
  it(`refuses a person beyond ${MAX_PEOPLE} and says why`, () => {
    const full = withPeople(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
    expect(full.people).toHaveLength(8);
    expect(addPerson(full, 'Ivo')).toEqual({
      ok: false,
      error: 'A trip can have 8 people at most.',
    });
  });

  it('gives 8 people 8 different colours', () => {
    const full = withPeople(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
    expect(new Set(full.people.map((p) => p.color)).size).toBe(8);
  });

  it('reuses a freed colour and leaves the others where they are', () => {
    const trip = ok(removePerson(withPeople(['Sanne', 'Daan', 'Noor']), 'p1'));
    expect(nextColor(trip.people)).toBe(1);
    const again = ok(addPerson(trip, 'Ivo', 'p9'));
    expect(again.people.map((p) => p.color)).toEqual([0, 2, 1]);
  });

  it('refuses a blank name and a name already on the trip', () => {
    const trip = withPeople(['Sanne']);
    expect(addPerson(trip, '  ')).toEqual({ ok: false, error: 'Type a name first.' });
    expect(addPerson(trip, 'sanne')).toEqual({
      ok: false,
      error: 'There is already a sanne on this trip. Add a letter to tell them apart.',
    });
  });

  // Requirement 5
  it('adds someone after costs exist without touching those costs', () => {
    const trip = withPeople(['Sanne', 'Daan', 'Noor']);
    const withCost = { ...trip, costs: [cost('c1', 'p0', ['p0', 'p1', 'p2'])] };

    const later = ok(addPerson(withCost, 'Ivo', 'p3'));
    expect(later.people.map((p) => p.name)).toEqual(['Sanne', 'Daan', 'Noor', 'Ivo']);
    expect(later.costs).toEqual(withCost.costs);
  });

  it('renames a person, also to a different casing of their own name', () => {
    const trip = withPeople(['Sanne', 'Daan']);
    expect(ok(renamePerson(trip, 'p0', 'SANNE')).people[0]?.name).toBe('SANNE');
    expect(renamePerson(trip, 'p0', 'daan').ok).toBe(false);
  });

  it('removes someone who is on nothing', () => {
    const trip = ok(removePerson(withPeople(['Sanne', 'Daan', 'Noor']), 'p2'));
    expect(trip.people.map((p) => p.name)).toEqual(['Sanne', 'Daan']);
  });

  it('keeps someone who paid a cost', () => {
    const trip = { ...withPeople(['Sanne', 'Daan', 'Noor']), costs: [cost('c1', 'p2', ['p0'])] };
    const result = removePerson(trip, 'p2');
    expect(result).toEqual({
      ok: false,
      error:
        'Noor can’t be removed yet. Noor paid or joined 1 cost. Take Noor off that cost first.',
    });
  });

  it('keeps someone who joined costs, and counts them', () => {
    const trip = {
      ...withPeople(['Sanne', 'Daan', 'Noor']),
      costs: [cost('c1', 'p0', ['p0', 'p2']), cost('c2', 'p1', ['p2'])],
    };
    expect(removeBlocker(trip, 'p2')).toMatch(/joined 2 costs\. Take Noor off those costs first\./);
  });

  it('keeps someone on a payback', () => {
    const trip = {
      ...withPeople(['Sanne', 'Daan', 'Noor']),
      paybacks: [{ id: 'b1', from: 'p2', to: 'p0', amountCents: 500, date: '2026-06-14' }],
    };
    expect(removeBlocker(trip, 'p2')).toBe(
      'Noor can’t be removed yet. Noor is on a payback. Undo it on Balances first.',
    );
    expect(removeBlocker(trip, 'p0')).toMatch(/Sanne is on a payback/);
    expect(removeBlocker(trip, 'p1')).toBeNull();
  });
});

describe('trip list details', () => {
  it('adds up the costs in cents', () => {
    const trip = {
      ...withPeople(['Sanne']),
      costs: [cost('a', 'p0', ['p0'], 1050), cost('b', 'p0', ['p0'], 333)],
    };
    expect(tripTotalCents(trip)).toBe(1383);
    expect(tripTotalCents(withPeople([]))).toBe(0);
  });

  it.each([
    ['Ardennes weekend', 'AW'],
    ['Texel', 'T'],
    ['  city trip to rome ', 'CT'],
  ])('shows %j as %s', (name, initials) => {
    expect(tripInitials(name)).toBe(initials);
  });

  it.each([
    [null, null, 'No dates yet'],
    ['2026-06-12', null, '12 Jun 2026'],
    ['2026-06-12', '2026-06-14', '12–14 Jun 2026'],
    ['2026-06-12', '2026-06-12', '12 Jun 2026'],
    ['2026-06-30', '2026-07-02', '30 Jun – 2 Jul 2026'],
    ['2026-12-30', '2027-01-02', '30 Dec 2026 – 2 Jan 2027'],
    ['nonsense', null, 'No dates yet'],
  ])('shows %s to %s as %j', (startDate, endDate, text) => {
    expect(formatTripDates({ startDate, endDate })).toBe(text);
  });
});
