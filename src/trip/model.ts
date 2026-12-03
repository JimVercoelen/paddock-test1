/** The trip and the rules for its friends. Pure functions: no storage, no screens. */

export const MIN_FRIENDS = 3;
export const MAX_FRIENDS = 8;
export const BADGE_COLOURS = 8;

/** One currency per trip; euro for now (no choice on screen). */
export type Currency = 'EUR';

export interface Friend {
  id: string;
  name: string;
  /** Index into the badge palette; fixed for this friend once picked. */
  colour: number;
}

/** A cost on the trip: what it was for, the amount in whole cents, who paid and who joined. */
export interface Cost {
  id: string;
  what: string;
  amountCents: number;
  paidBy: string;
  joined: string[];
}

export interface Trip {
  version: 1;
  name: string;
  currency: Currency;
  friends: Friend[];
  costs: Cost[];
  /** True once the organiser pressed "Start trip"; from then on the page opens on Costs. */
  started: boolean;
}

export type Result = { ok: true; trip: Trip } | { ok: false; error: string };

export const MESSAGES = {
  nameMissing: 'Type a name first.',
  nameTaken: (name: string) => `There is already a friend called ${name}.`,
  tooMany: `A trip has ${MIN_FRIENDS} to ${MAX_FRIENDS} friends. Remove someone before adding a new friend.`,
  tooFew: `A trip has ${MIN_FRIENDS} to ${MAX_FRIENDS} friends. Add someone before removing a friend, or rename them instead.`,
  inCost: (name: string) => `${name} is in a cost, so they can't be removed. Take them out of that cost first.`,
} as const;

/** The words shown when a cost can't be saved: one per problem, under its field. */
export const COST_MESSAGES = {
  whatMissing: 'Type what the cost was for.',
  amount: 'Type an amount above € 0,00, like 12,50.',
  payer: 'Pick who paid.',
  nobodyJoined: 'Pick at least one person who joined.',
  summary: "This cost can't be saved yet. Check the lines in red.",
} as const;

export function emptyTrip(): Trip {
  return { version: 1, name: '', currency: 'EUR', friends: [], costs: [], started: false };
}

let counter = 0;
export function newId(): string {
  counter += 1;
  return `${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

function nameTaken(trip: Trip, name: string, exceptId?: string): boolean {
  const lower = name.toLocaleLowerCase();
  return trip.friends.some((f) => f.id !== exceptId && f.name.toLocaleLowerCase() === lower);
}

function freeColour(trip: Trip): number {
  const used = new Set(trip.friends.map((f) => f.colour));
  for (let i = 0; i < BADGE_COLOURS; i += 1) {
    if (!used.has(i)) return i;
  }
  return trip.friends.length % BADGE_COLOURS;
}

export function renameTrip(trip: Trip, name: string): Trip {
  return { ...trip, name };
}

export function addFriend(trip: Trip, rawName: string, id: string = newId()): Result {
  const name = cleanName(rawName);
  if (!name) return { ok: false, error: MESSAGES.nameMissing };
  if (trip.friends.length >= MAX_FRIENDS) return { ok: false, error: MESSAGES.tooMany };
  if (nameTaken(trip, name)) return { ok: false, error: MESSAGES.nameTaken(name) };
  const friend: Friend = { id, name, colour: freeColour(trip) };
  return { ok: true, trip: { ...trip, friends: [...trip.friends, friend] } };
}

export function renameFriend(trip: Trip, id: string, rawName: string): Result {
  const name = cleanName(rawName);
  if (!name) return { ok: false, error: MESSAGES.nameMissing };
  if (nameTaken(trip, name, id)) return { ok: false, error: MESSAGES.nameTaken(name) };
  return {
    ok: true,
    trip: { ...trip, friends: trip.friends.map((f) => (f.id === id ? { ...f, name } : f)) },
  };
}

export function isInACost(trip: Trip, id: string): boolean {
  return trip.costs.some((c) => c.paidBy === id || c.joined.includes(id));
}

export function removeFriend(trip: Trip, id: string): Result {
  const friend = trip.friends.find((f) => f.id === id);
  if (!friend) return { ok: true, trip };
  if (isInACost(trip, id)) return { ok: false, error: MESSAGES.inCost(friend.name) };
  if (trip.started && trip.friends.length <= MIN_FRIENDS) return { ok: false, error: MESSAGES.tooFew };
  return { ok: true, trip: { ...trip, friends: trip.friends.filter((f) => f.id !== id) } };
}

export function canStart(trip: Trip): boolean {
  return !trip.started && trip.friends.length >= MIN_FRIENDS && trip.friends.length <= MAX_FRIENDS;
}

export function startTrip(trip: Trip): Trip {
  return canStart(trip) ? { ...trip, started: true } : trip;
}

export function initial(name: string): string {
  return (Array.from(name.trim())[0] ?? '?').toLocaleUpperCase();
}

/** What the cost form holds while the organiser types. */
export interface CostDraft {
  what: string;
  amount: string;
  paidBy: string | null;
  joined: string[];
}

export type CostField = 'what' | 'amount' | 'paidBy' | 'joined';
export type CostProblems = Partial<Record<CostField, string>>;

export type CostResult = { ok: true; trip: Trip; cost: Cost } | { ok: false; problems: CostProblems };

/**
 * Reads an amount typed in euros into whole cents, or null when it isn't one.
 * Takes "12", "12,5", "12,50", "12.50", "1.234,56", "1,234.56", "€ 12,50".
 */
export function parseAmount(raw: string): number | null {
  const text = raw.replace(/[€\s]/g, '');
  if (!text) return null;
  let euros: string;
  let cents = '';
  const lastComma = text.lastIndexOf(',');
  const lastDot = text.lastIndexOf('.');
  const sep = Math.max(lastComma, lastDot);
  const tail = sep >= 0 ? text.slice(sep + 1) : '';
  // The last comma or dot is the decimal mark when one or two digits follow it.
  if (sep >= 0 && /^\d{1,2}$/.test(tail)) {
    euros = text.slice(0, sep);
    cents = tail;
  } else {
    euros = text;
  }
  // What's left may only hold digits, with dots or commas between groups of three
  // (grouped amounts don't start with 0, so "0,001" or "0.123" are refused, not read as euros).
  if (euros === '') euros = '0';
  if (!/^[1-9]\d{0,2}([.,]\d{3})+$|^\d+$/.test(euros)) return null;
  const whole = Number(euros.replace(/[.,]/g, ''));
  const value = whole * 100 + Number(cents.padEnd(2, '0') || '0');
  return Number.isSafeInteger(value) ? value : null;
}

/** Shows cents in the form's amount field: "12,50" (no symbol, no thousands dots). */
export function amountText(cents: number): string {
  return `${Math.floor(cents / 100)},${(cents % 100).toString().padStart(2, '0')}`;
}

/** A new cost: everyone on the trip joined, nobody picked as payer yet. */
export function emptyDraft(trip: Trip): CostDraft {
  return { what: '', amount: '', paidBy: null, joined: trip.friends.map((f) => f.id) };
}

export function draftFrom(cost: Cost): CostDraft {
  return { what: cost.what, amount: amountText(cost.amountCents), paidBy: cost.paidBy, joined: [...cost.joined] };
}

/** Checks a draft; every problem gets its own line. */
export function checkCost(trip: Trip, draft: CostDraft): { problems: CostProblems; amountCents: number | null } {
  const problems: CostProblems = {};
  const ids = new Set(trip.friends.map((f) => f.id));
  if (!cleanName(draft.what)) problems.what = COST_MESSAGES.whatMissing;
  const amountCents = parseAmount(draft.amount);
  if (amountCents === null || amountCents <= 0) problems.amount = COST_MESSAGES.amount;
  if (!draft.paidBy || !ids.has(draft.paidBy)) problems.paidBy = COST_MESSAGES.payer;
  if (!draft.joined.some((id) => ids.has(id))) problems.joined = COST_MESSAGES.nobodyJoined;
  return { problems, amountCents };
}

/** Adds a new cost, or fixes the one with this id when it is on the trip. */
export function saveCost(trip: Trip, draft: CostDraft, id: string = newId()): CostResult {
  const { problems, amountCents } = checkCost(trip, draft);
  if (Object.keys(problems).length > 0 || amountCents === null || !draft.paidBy) return { ok: false, problems };
  // Keep who joined in the trip's own order, without doubles or friends no longer on it.
  const joined = trip.friends.map((f) => f.id).filter((fid) => draft.joined.includes(fid));
  const cost: Cost = { id, what: cleanName(draft.what), amountCents, paidBy: draft.paidBy, joined };
  const exists = trip.costs.some((c) => c.id === id);
  const costs = exists ? trip.costs.map((c) => (c.id === id ? cost : c)) : [...trip.costs, cost];
  return { ok: true, trip: { ...trip, costs }, cost };
}

export function removeCost(trip: Trip, id: string): Trip {
  return { ...trip, costs: trip.costs.filter((c) => c.id !== id) };
}
