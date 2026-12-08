// Trip rules and saving. No screen code here, so it can be tested on its own.

export const STORAGE_KEY = 'trips.trip';
export const MIN_PEOPLE = 3;
export const MAX_PEOPLE = 8;

export const MESSAGES = {
  noName: 'Give the trip a name.',
  tooFew: 'Add at least 3 people.',
  duplicate: (name) => `Two people are called ${name}. Change one name.`,
  max: '8 people is the most.',
  locked: 'People who paid for or joined a cost stay on the trip.',
};

let counter = 0;
export function newId() {
  counter += 1;
  return `${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

const clean = (s) => String(s ?? '').trim().replace(/\s+/g, ' ');

/**
 * Checks a draft trip from Trip setup.
 * draft: { name, people: [{ id, name }] }. Blank people rows are ignored,
 * except a person in `locked` (used in a cost): their name can't be emptied.
 * Returns { ok, errors: { name?, people?, refusedIds? }, trip? }.
 * refusedIds: the people rows to mark as refused.
 */
export function validateDraft(draft, locked = new Set()) {
  const errors = {};
  const name = clean(draft.name);
  if (!name) errors.name = MESSAGES.noName;

  const all = (draft.people || []).map((p) => ({ id: p.id, name: clean(p.name) }));
  const blankLocked = all.filter((p) => !p.name && locked.has(p.id)).map((p) => p.id);
  const people = all.filter((p) => p.name);

  if (blankLocked.length) {
    errors.people = MESSAGES.locked;
    errors.refusedIds = blankLocked;
  } else if (people.length < MIN_PEOPLE) {
    errors.people = MESSAGES.tooFew;
  } else if (people.length > MAX_PEOPLE) {
    errors.people = MESSAGES.max;
  } else {
    const seen = new Map();
    for (const p of people) {
      const key = p.name.toLocaleLowerCase();
      if (seen.has(key)) {
        errors.people = MESSAGES.duplicate(seen.get(key).name);
        errors.refusedIds = [seen.get(key).id, p.id];
        break;
      }
      seen.set(key, p);
    }
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, errors: {}, trip: { name, people } };
}

/** People ids that paid for or joined a cost: they can't be removed. */
export function lockedPeople(trip) {
  const ids = new Set();
  for (const c of trip?.costs || []) {
    if (c.paidBy) ids.add(c.paidBy);
    for (const id of c.joined || []) ids.add(id);
  }
  return ids;
}

/**
 * Applies a checked draft to the saved trip (or starts one).
 * Keeps costs; refuses to drop a person a cost still uses.
 */
export function applyDraft(existing, checked) {
  const locked = lockedPeople(existing);
  const keptIds = new Set(checked.people.map((p) => p.id));
  for (const id of locked) {
    if (!keptIds.has(id)) throw new Error('A person used in a cost cannot be removed.');
  }
  return {
    version: 1,
    name: checked.name,
    people: checked.people.map((p) => ({ id: p.id, name: p.name })),
    costs: existing?.costs ? existing.costs.map((c) => ({ ...c, joined: [...(c.joined || [])] })) : [],
  };
}

function isTrip(t) {
  return (
    t && typeof t === 'object' &&
    typeof t.name === 'string' && t.name.trim() &&
    Array.isArray(t.people) && t.people.length >= MIN_PEOPLE && t.people.length <= MAX_PEOPLE &&
    t.people.every((p) => p && typeof p.id === 'string' && typeof p.name === 'string') &&
    Array.isArray(t.costs)
  );
}

/** Reads the saved trip; null when there is none or it can't be read. */
export function loadTrip(storage) {
  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const t = JSON.parse(raw);
    return isTrip(t) ? t : null;
  } catch {
    return null;
  }
}

/** Saves the whole trip. Returns false when the browser refuses (private mode, full). */
export function saveTrip(storage, trip) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(trip));
    return true;
  } catch {
    return false;
  }
}

export function clearTrip(storage) {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing to clear */
  }
}
