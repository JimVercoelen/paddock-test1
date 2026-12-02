import { beforeEach, describe, expect, it } from 'vitest';
import { loadTrips, saveTrips, STORAGE_KEY, STORAGE_VERSION } from './storage';
import { addPerson, createTrip } from './trips';
import type { Trip } from './types';

function tripWithPeople(names: string[]): Trip {
  let trip = createTrip('Ardennes weekend', new Date('2026-06-01T10:00:00Z'), 'trip-1');
  names.forEach((name, i) => {
    const result = addPerson(trip, name, `p${i}`);
    if (!result.ok) throw new Error(result.error);
    trip = result.trip;
  });
  return trip;
}

/** A Storage stand-in whose calls all throw, like a browser with blocked storage. */
const throwingStorage = {
  getItem() {
    throw new Error('blocked');
  },
  setItem() {
    throw new Error('blocked');
  },
} as unknown as Storage;

describe('trip storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  // Requirement 1 (at the storage level): what is saved comes back after a reload.
  it('reads back a saved trip with its people', () => {
    const trip = tripWithPeople(['Sanne', 'Daan', 'Noor']);
    expect(saveTrips([trip])).toBe(true);

    const loaded = loadTrips();
    expect(loaded).toEqual([trip]);
    expect(loaded[0]?.people.map((p) => p.name)).toEqual(['Sanne', 'Daan', 'Noor']);
  });

  it('saves everything under one key with its version', () => {
    saveTrips([tripWithPeople([])]);

    expect(Object.keys(localStorage)).toEqual([STORAGE_KEY]);
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(saved.version).toBe(STORAGE_VERSION);
    expect(saved.trips).toHaveLength(1);
  });

  // Requirement 2: the trip's currency is stored, always euro.
  it('stores euro as the trip currency', () => {
    saveTrips([tripWithPeople([])]);

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(saved.trips[0].currency).toBe('EUR');
    expect(loadTrips()[0]?.currency).toBe('EUR');
  });

  // Requirement 4: empty or broken storage starts clean instead of crashing.
  describe('starts clean on empty or broken storage', () => {
    it.each([
      ['nothing saved', null],
      ['an empty string', ''],
      ['text that is not JSON', '{not json'],
      ['JSON null', 'null'],
      ['a bare list', '[]'],
      ['no version', JSON.stringify({ trips: [] })],
      ['an unknown version', JSON.stringify({ version: 99, trips: [] })],
      ['trips that are not a list', JSON.stringify({ version: 1, trips: {} })],
      [
        'a trip missing its people',
        JSON.stringify({ version: 1, trips: [{ id: 'x', name: 'X' }] }),
      ],
    ])('%s', (_label, raw) => {
      if (raw !== null) localStorage.setItem(STORAGE_KEY, raw);
      expect(loadTrips()).toEqual([]);
    });

    it('a trip in another currency', () => {
      const trip = { ...tripWithPeople([]), currency: 'USD' };
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, trips: [trip] }));
      expect(loadTrips()).toEqual([]);
    });

    it('a cost amount that is not whole cents', () => {
      const trip = {
        ...tripWithPeople(['Sanne']),
        costs: [
          {
            id: 'c',
            what: 'Food',
            amountCents: 9.5,
            paidBy: 'p0',
            joinedBy: ['p0'],
            date: '2026-06-12',
          },
        ],
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, trips: [trip] }));
      expect(loadTrips()).toEqual([]);
    });

    it('a browser whose storage throws', () => {
      expect(loadTrips(throwingStorage)).toEqual([]);
    });
  });

  it('reports a refused save instead of throwing', () => {
    expect(saveTrips([tripWithPeople([])], throwingStorage)).toBe(false);
  });
});
