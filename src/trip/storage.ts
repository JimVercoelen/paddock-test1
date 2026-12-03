import { BADGE_COLOURS, MAX_FRIENDS, type Cost, type Friend, type Trip } from './model';

/** The one trip lives in this browser's own storage under this key. */
export const STORAGE_KEY = 'trip-costs/trip/v1';

function isFriend(value: unknown): value is Friend {
  const f = value as Friend;
  return (
    !!f &&
    typeof f.id === 'string' &&
    typeof f.name === 'string' &&
    Number.isInteger(f.colour) &&
    f.colour >= 0 &&
    f.colour < BADGE_COLOURS
  );
}

function isCost(value: unknown): value is Cost {
  const c = value as Cost;
  return (
    !!c &&
    typeof c.id === 'string' &&
    typeof c.what === 'string' &&
    Number.isInteger(c.amountCents) &&
    typeof c.paidBy === 'string' &&
    Array.isArray(c.joined) &&
    c.joined.every((j) => typeof j === 'string')
  );
}

function isTrip(value: unknown): value is Trip {
  const t = value as Trip;
  return (
    !!t &&
    t.version === 1 &&
    typeof t.name === 'string' &&
    t.currency === 'EUR' &&
    typeof t.started === 'boolean' &&
    Array.isArray(t.friends) &&
    t.friends.length <= MAX_FRIENDS &&
    t.friends.every(isFriend) &&
    new Set(t.friends.map((f) => f.id)).size === t.friends.length &&
    Array.isArray(t.costs) &&
    t.costs.every(isCost)
  );
}

/** The saved trip, or null when there is none (or it can't be read). */
export function loadTrip(storage: Storage | undefined = safeStorage()): Trip | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isTrip(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Saves the trip; false when this browser refuses (private window, storage full or blocked). */
export function saveTrip(trip: Trip, storage: Storage | undefined = safeStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(trip));
    return true;
  } catch {
    return false;
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}
