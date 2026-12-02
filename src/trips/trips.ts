import type { Person, Trip } from './types';

/** A trip is for 3 to 8 people. Below 3 the page asks for more; 8 is a hard limit. */
export const MIN_PEOPLE = 3;
export const MAX_PEOPLE = 8;
/** One colour per person; there are as many colours as the most people a trip can have. */
export const PERSON_COLOR_COUNT = 8;
export const MAX_NAME_LENGTH = 60;

export type Result = { ok: true; trip: Trip } | { ok: false; error: string };

/** `crypto.randomUUID` only exists on secure pages (https, localhost), not on a LAN address. */
export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/** Checks a trip name; returns the error to show, or null when it is fine. */
export function tripNameError(name: string): string | null {
  const clean = cleanName(name);
  if (!clean) return 'Give the trip a name.';
  if (clean.length > MAX_NAME_LENGTH)
    return `Keep the name to ${MAX_NAME_LENGTH} characters or fewer.`;
  return null;
}

export function createTrip(name: string, now: Date = new Date(), id: string = newId()): Trip {
  return {
    id,
    name: cleanName(name),
    currency: 'EUR',
    startDate: null,
    endDate: null,
    people: [],
    planItems: [],
    costs: [],
    paybacks: [],
    createdAt: now.toISOString(),
  };
}

export function renameTrip(trip: Trip, name: string): Result {
  const error = tripNameError(name);
  if (error) return { ok: false, error };
  return { ok: true, trip: { ...trip, name: cleanName(name) } };
}

/** The first colour nobody on the trip has, so colours stay unique and never move. */
export function nextColor(people: Person[]): number {
  const used = new Set(people.map((p) => p.color));
  for (let i = 0; i < PERSON_COLOR_COUNT; i++) {
    if (!used.has(i)) return i;
  }
  return people.length % PERSON_COLOR_COUNT;
}

function personNameError(trip: Trip, name: string, exceptId?: string): string | null {
  const clean = cleanName(name);
  if (!clean) return 'Type a name first.';
  if (clean.length > MAX_NAME_LENGTH)
    return `Keep the name to ${MAX_NAME_LENGTH} characters or fewer.`;
  const taken = trip.people.some(
    (p) => p.id !== exceptId && p.name.toLocaleLowerCase() === clean.toLocaleLowerCase(),
  );
  if (taken) return `There is already a ${clean} on this trip. Add a letter to tell them apart.`;
  return null;
}

/** Adds a person; anyone can join at any time, also after costs exist (they only share new costs they join). */
export function addPerson(trip: Trip, name: string, id: string = newId()): Result {
  if (trip.people.length >= MAX_PEOPLE) {
    return { ok: false, error: `A trip can have ${MAX_PEOPLE} people at most.` };
  }
  const error = personNameError(trip, name);
  if (error) return { ok: false, error };
  const person: Person = { id, name: cleanName(name), color: nextColor(trip.people) };
  return { ok: true, trip: { ...trip, people: [...trip.people, person] } };
}

export function renamePerson(trip: Trip, personId: string, name: string): Result {
  const error = personNameError(trip, name, personId);
  if (error) return { ok: false, error };
  return {
    ok: true,
    trip: {
      ...trip,
      people: trip.people.map((p) => (p.id === personId ? { ...p, name: cleanName(name) } : p)),
    },
  };
}

/** How many costs (paid or joined) and paybacks a person is on. */
export function personUsage(trip: Trip, personId: string): { costs: number; paybacks: number } {
  const costs = trip.costs.filter(
    (c) => c.paidBy === personId || c.joinedBy.includes(personId),
  ).length;
  const paybacks = trip.paybacks.filter((p) => p.from === personId || p.to === personId).length;
  return { costs, paybacks };
}

/** Why a person can't be removed, or null when they can. */
export function removeBlocker(trip: Trip, personId: string): string | null {
  const person = trip.people.find((p) => p.id === personId);
  if (!person) return null;
  const { costs, paybacks } = personUsage(trip, personId);
  if (costs > 0) {
    const n = costs === 1 ? '1 cost' : `${costs} costs`;
    return `${person.name} can’t be removed yet. ${person.name} paid or joined ${n}. Take ${person.name} off ${costs === 1 ? 'that cost' : 'those costs'} first.`;
  }
  if (paybacks > 0) {
    const n = paybacks === 1 ? 'a payback' : `${paybacks} paybacks`;
    return `${person.name} can’t be removed yet. ${person.name} is on ${n}. Undo ${paybacks === 1 ? 'it' : 'them'} on Balances first.`;
  }
  return null;
}

export function removePerson(trip: Trip, personId: string): Result {
  const blocker = removeBlocker(trip, personId);
  if (blocker) return { ok: false, error: blocker };
  return { ok: true, trip: { ...trip, people: trip.people.filter((p) => p.id !== personId) } };
}

export function tripTotalCents(trip: Trip): number {
  return trip.costs.reduce((sum, c) => sum + c.amountCents, 0);
}

/** "AW" for "Ardennes weekend", "T" for "Texel". */
export function tripInitials(name: string): string {
  const words = cleanName(name).split(' ').filter(Boolean);
  return words
    .slice(0, 2)
    .map((w) => Array.from(w)[0]?.toLocaleUpperCase() ?? '')
    .join('');
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseDay(day: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return null;
  const [, y, m, d] = match;
  const month = Number(m);
  if (month < 1 || month > 12) return null;
  return { y: Number(y), m: month, d: Number(d) };
}

/** "12–14 Jun 2026", "30 Jun – 2 Jul 2026", or "No dates yet". Dates are plain days, no timezone. */
export function formatTripDates(trip: Pick<Trip, 'startDate' | 'endDate'>): string {
  const start = trip.startDate ? parseDay(trip.startDate) : null;
  const end = trip.endDate ? parseDay(trip.endDate) : null;
  if (!start || !end) {
    const one = start ?? end;
    return one ? `${one.d} ${MONTHS[one.m - 1]} ${one.y}` : 'No dates yet';
  }
  if (start.y !== end.y) {
    return `${start.d} ${MONTHS[start.m - 1]} ${start.y} – ${end.d} ${MONTHS[end.m - 1]} ${end.y}`;
  }
  if (start.m !== end.m) {
    return `${start.d} ${MONTHS[start.m - 1]} – ${end.d} ${MONTHS[end.m - 1]} ${end.y}`;
  }
  if (start.d === end.d) return `${start.d} ${MONTHS[start.m - 1]} ${start.y}`;
  return `${start.d}–${end.d} ${MONTHS[start.m - 1]} ${start.y}`;
}

export function peopleCount(n: number): string {
  return n === 1 ? '1 person' : `${n} people`;
}
