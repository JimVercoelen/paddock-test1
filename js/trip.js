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

// ---- Costs ----

export const COST_MESSAGES = {
  noWhat: 'Say what it was.',
  noAmount: 'Fill in an amount above €0.',
  badAmount: "That's not an amount. Try 12.50.",
  noPayer: 'Choose who paid.',
  noJoined: 'Tick at least one person who joined.',
};

// Up to 7 euro digits keeps every sum far inside safe whole numbers.
const AMOUNT = /^(-?)(\d{0,7})(?:[.,](\d{0,2}))?$/;

/**
 * Reads an amount as typed on a phone: "12,50", "12.50", "€ 12.5" and "12" all work.
 * Returns { cents } or { error: 'empty' | 'notPositive' | 'unreadable' }.
 */
export function parseAmount(text) {
  const s = String(text ?? '').replace(/\s+/g, '').replace(/^€/, '');
  if (!s) return { error: 'empty' };
  const m = AMOUNT.exec(s);
  if (!m || (!m[2] && !m[3])) return { error: 'unreadable' };
  const cents = Number(m[2] || '0') * 100 + Number((m[3] || '').padEnd(2, '0'));
  if (m[1] || cents <= 0) return { error: 'notPositive' };
  return { cents };
}

/** "€12.50": euro sign in front, a dot, always two decimals. */
export function formatAmount(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.round(cents));
  const euros = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}€${euros}.${String(abs % 100).padStart(2, '0')}`;
}

/** The amount as it shows in the form's field when a cost is opened: "12.50". */
export function amountInput(cents) {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

/**
 * Checks a cost from the form against the trip's people.
 * draft: { what, amount (text as typed), paidBy, joined: [ids] }.
 * Returns { ok, errors: { what?, amount?, paidBy?, joined? }, cost? }.
 */
export function validateCost(draft, trip) {
  const errors = {};
  const ids = new Set((trip?.people || []).map((p) => p.id));
  const what = clean(draft.what);
  if (!what) errors.what = COST_MESSAGES.noWhat;

  const amount = parseAmount(draft.amount);
  if (amount.error === 'unreadable') errors.amount = COST_MESSAGES.badAmount;
  else if (amount.error) errors.amount = COST_MESSAGES.noAmount;

  if (!draft.paidBy || !ids.has(draft.paidBy)) errors.paidBy = COST_MESSAGES.noPayer;

  // Keep the trip's order of people, whatever order they were ticked in.
  const ticked = new Set(draft.joined || []);
  const joined = (trip?.people || []).filter((p) => ticked.has(p.id)).map((p) => p.id);
  if (!joined.length) errors.joined = COST_MESSAGES.noJoined;

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, errors: {}, cost: { what, cents: amount.cents, paidBy: draft.paidBy, joined } };
}

/** Adds a checked cost as the newest one. Returns a new trip. */
export function addCost(trip, checked, id = newId()) {
  return { ...trip, costs: [...trip.costs, { id, ...checked }] };
}

/** Replaces a cost, keeping its place. Throws when it's gone (removed in another tab). */
export function updateCost(trip, id, checked) {
  if (!trip.costs.some((c) => c.id === id)) throw new Error('That cost is gone.');
  return { ...trip, costs: trip.costs.map((c) => (c.id === id ? { id, ...checked } : c)) };
}

/** Removes a cost. Returns a new trip; unchanged when it's already gone. */
export function removeCost(trip, id) {
  return { ...trip, costs: trip.costs.filter((c) => c.id !== id) };
}

/** The trip's costs, newest first (costs are kept in the order they were added). */
export function costsNewestFirst(trip) {
  return [...(trip?.costs || [])].reverse();
}

export function tripTotal(trip) {
  return (trip?.costs || []).reduce((sum, c) => sum + (Number.isSafeInteger(c.cents) ? c.cents : 0), 0);
}
