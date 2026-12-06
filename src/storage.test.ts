import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY, askToKeepData, clearTrip, loadTrip, saveTrip } from './storage';
import type { Trip } from './trip';

const trip: Trip = {
  name: 'Weekend in the hills',
  friends: [
    { id: 'f1', name: 'Sam' },
    { id: 'f2', name: 'Lou' },
    { id: 'f3', name: 'Ada' },
  ],
  costs: [{ id: 'c1', what: 'Groceries', amountCents: 1000, paidBy: 'f1', joinedBy: ['f1', 'f2', 'f3'] }],
};

/** A storage that throws on every call, like a browser with storage blocked. */
function blockedStorage(): Storage {
  const fail = () => {
    throw new DOMException('blocked', 'SecurityError');
  };
  return {
    length: 0,
    key: fail,
    getItem: fail,
    setItem: fail,
    removeItem: fail,
    clear: fail,
  } as unknown as Storage;
}

describe('saving and loading the trip', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('loads nothing when no trip is saved', () => {
    expect(loadTrip()).toBeNull();
  });

  it('loads the trip it saved', () => {
    expect(saveTrip(trip)).toBe(true);
    expect(loadTrip()).toEqual(trip);
  });

  it('keeps the trip under its versioned key', () => {
    saveTrip(trip);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')).toEqual(trip);
  });

  it('a later save replaces the earlier one', () => {
    saveTrip(trip);
    const renamed = { ...trip, name: 'Beach weekend' };
    saveTrip(renamed);
    expect(loadTrip()?.name).toBe('Beach weekend');
  });

  it('starts fresh when the saved trip is broken JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{"name": "Weekend", "friends": [');
    expect(loadTrip()).toBeNull();
  });

  it.each([
    ['null', null],
    ['a number', 42],
    ['an array', [trip]],
    ['no friends list', { name: 'Weekend', costs: [] }],
    ['a friend without a name', { ...trip, friends: [{ id: 'f1' }] }],
    ['an amount in decimal euro', { ...trip, costs: [{ ...trip.costs[0], amountCents: 10.5 }] }],
    ['an amount as text', { ...trip, costs: [{ ...trip.costs[0], amountCents: '1000' }] }],
    ['joined by a non-id', { ...trip, costs: [{ ...trip.costs[0], joinedBy: [1, 2] }] }],
  ])('starts fresh when the saved trip has the wrong shape: %s', (_label, value) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    expect(loadTrip()).toBeNull();
  });

  it('starts fresh instead of crashing when storage is blocked', () => {
    expect(loadTrip(blockedStorage())).toBeNull();
  });

  it('starts fresh instead of crashing when the browser refuses access to storage at all', () => {
    // Safari with storage blocked throws as soon as window.localStorage is read.
    const spy = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    try {
      expect(loadTrip()).toBeNull();
      expect(saveTrip(trip)).toBe(false);
      expect(() => clearTrip()).not.toThrow();
    } finally {
      spy.mockRestore();
    }
  });

  it('says so when the browser refuses to save', () => {
    expect(saveTrip(trip, blockedStorage())).toBe(false);
  });

  it('forgets the trip, and does not crash when storage is blocked', () => {
    saveTrip(trip);
    clearTrip();
    expect(loadTrip()).toBeNull();
    expect(() => clearTrip(blockedStorage())).not.toThrow();
  });
});

describe('asking the browser to keep the data', () => {
  function manager(overrides: Partial<StorageManager>): StorageManager {
    return overrides as StorageManager;
  }

  it('asks to keep the data and reports yes', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    const persisted = vi.fn().mockResolvedValue(false);
    expect(await askToKeepData(manager({ persist, persisted }))).toBe(true);
    expect(persist).toHaveBeenCalledOnce();
  });

  it('does not ask again when the data is already kept', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    const persisted = vi.fn().mockResolvedValue(true);
    expect(await askToKeepData(manager({ persist, persisted }))).toBe(true);
    expect(persist).not.toHaveBeenCalled();
  });

  it('reports no when the browser says no', async () => {
    const persist = vi.fn().mockResolvedValue(false);
    expect(await askToKeepData(manager({ persist }))).toBe(false);
  });

  it('reports no when the browser cannot be asked', async () => {
    expect(await askToKeepData(undefined)).toBe(false);
    expect(await askToKeepData(manager({}))).toBe(false);
  });

  it('reports no instead of crashing when asking fails', async () => {
    const persist = vi.fn().mockRejectedValue(new Error('not allowed'));
    expect(await askToKeepData(manager({ persist }))).toBe(false);
  });
});
