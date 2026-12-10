export const STORAGE_KEY = 'trips';
export const VERSION = 1;

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

const isPerson = (p) => isObject(p) && typeof p.id === 'string' && typeof p.name === 'string';

const isCost = (c) =>
  isObject(c) &&
  typeof c.id === 'string' &&
  typeof c.what === 'string' &&
  Number.isSafeInteger(c.amountCents) &&
  c.amountCents > 0 &&
  typeof c.paidBy === 'string' &&
  Array.isArray(c.joinedBy) &&
  c.joinedBy.every((id) => typeof id === 'string');

const isTrip = (t) =>
  isObject(t) &&
  typeof t.id === 'string' &&
  typeof t.name === 'string' &&
  Array.isArray(t.people) &&
  t.people.every(isPerson) &&
  Array.isArray(t.costs) &&
  t.costs.every(isCost);

// Reads the saved text. Nothing saved yet is an empty, readable store.
// Anything we can't fully understand (bad JSON, wrong shape, a newer version) is
// reported as unreadable so the caller leaves it untouched.
export const parseSaved = (raw) => {
  if (raw === null || raw === undefined) return { ok: true, trips: [] };
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false };
  }
  if (!isObject(data) || data.version !== VERSION || !Array.isArray(data.trips) || !data.trips.every(isTrip)) {
    return { ok: false };
  }
  return { ok: true, trips: data.trips };
};

export const serialize = (trips) => JSON.stringify({ version: VERSION, trips });

export const loadTrips = (storage) => {
  try {
    return parseSaved(storage.getItem(STORAGE_KEY));
  } catch {
    return { ok: false };
  }
};

export const saveTrips = (storage, trips) => {
  storage.setItem(STORAGE_KEY, serialize(trips));
};
