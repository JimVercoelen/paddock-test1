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

// ---- Balances and settle up ----

const validCents = (c) => Number.isSafeInteger(c?.cents) && c.cents > 0;

/**
 * Splits a cost equally among its joiners, in whole cents.
 * Cents that don't divide go one each to the first joiners, so the shares always add up to the cost.
 * Returns [{ id, cents }] in the joiners' order.
 */
export function splitCost(cents, joined) {
  const n = joined.length;
  if (!n) return [];
  const base = Math.floor(cents / n);
  const left = cents - base * n;
  return joined.map((id, i) => ({ id, cents: base + (i < left ? 1 : 0) }));
}

/**
 * Per person, in the trip's order: what they paid, their share, and balance = paid - share
 * (above zero: gets back; below zero: owes). All balances add up to zero.
 * A cost whose payer or joiners are no longer on the trip only counts the people still on it;
 * one with no payer or nobody left joining is left out, so the sum stays zero.
 */
export function balances(trip) {
  const people = trip?.people || [];
  const rows = new Map(people.map((p) => [p.id, { id: p.id, name: p.name, paid: 0, share: 0, balance: 0 }]));
  for (const c of trip?.costs || []) {
    if (!validCents(c) || !rows.has(c.paidBy)) continue;
    const joined = (c.joined || []).filter((id, i, all) => rows.has(id) && all.indexOf(id) === i);
    if (!joined.length) continue;
    rows.get(c.paidBy).paid += c.cents;
    for (const s of splitCost(c.cents, joined)) rows.get(s.id).share += s.cents;
  }
  for (const r of rows.values()) r.balance = r.paid - r.share;
  return [...rows.values()];
}

/**
 * The fewest payments that bring everyone to zero.
 * Splits the people who owe or get back into as many groups as possible that square up
 * within themselves (n people in g groups need n - g payments, the least possible),
 * then inside each group the biggest ower pays the biggest getter until it's settled.
 * rows: [{ id, balance }] (from balances()). Returns [{ from, to, cents }].
 */
export function settleUp(rows) {
  const open = rows.filter((r) => r.balance !== 0);
  const n = open.length;
  if (!n) return [];
  // Trying every grouping grows as 3^n: fine for a trip (8 people at most), not for big lists.
  if (n > 2 * MAX_PEOPLE) throw new Error('Too many people to settle up.');
  const full = (1 << n) - 1;
  const sum = new Array(full + 1).fill(0);
  for (let m = 1; m <= full; m += 1) {
    const low = m & -m;
    sum[m] = sum[m ^ low] + open[31 - Math.clz32(low)].balance;
  }
  // most[m]: the most groups a set that squares up can be split into; pick[m]: its first group.
  const most = new Array(full + 1).fill(-1);
  const pick = new Array(full + 1).fill(0);
  most[0] = 0;
  for (let m = 1; m <= full; m += 1) {
    if (sum[m] !== 0) continue;
    const low = m & -m;
    const rest = m ^ low;
    // Every group holding the lowest person: s runs over the subsets of the rest.
    for (let s = rest; ; s = (s - 1) & rest) {
      const group = s | low;
      if (sum[group] === 0 && most[m ^ group] >= 0 && most[m ^ group] + 1 > most[m]) {
        most[m] = most[m ^ group] + 1;
        pick[m] = group;
      }
      if (s === 0) break;
    }
  }
  if (most[full] < 0) throw new Error('Balances do not add up to zero.');

  const payments = [];
  for (let m = full; m; m ^= pick[m]) {
    const group = open.filter((_, i) => pick[m] & (1 << i)).map((r) => ({ id: r.id, left: r.balance }));
    for (;;) {
      const owers = group.filter((g) => g.left < 0);
      if (!owers.length) break;
      // Biggest first; on a tie the one earlier in the trip goes first.
      const ower = owers.reduce((a, b) => (b.left < a.left ? b : a));
      const getter = group.filter((g) => g.left > 0).reduce((a, b) => (b.left > a.left ? b : a));
      const cents = Math.min(-ower.left, getter.left);
      payments.push({ from: ower.id, to: getter.id, cents });
      ower.left += cents;
      getter.left -= cents;
    }
  }
  // Show them in the trip's order of who pays.
  const order = new Map(rows.map((r, i) => [r.id, i]));
  return payments.sort((a, b) => order.get(a.from) - order.get(b.from) || order.get(a.to) - order.get(b.to));
}
