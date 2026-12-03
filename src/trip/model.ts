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

/** A cost on the trip. Filled in by TRIP-4; here only to protect friends who are in one. */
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
