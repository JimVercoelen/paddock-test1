import type { Cost, Payback, Person, PlanItem, Trip } from './types';

/** All trips live under this one key in browser storage. */
export const STORAGE_KEY = 'trips';

/** Bump this (and upgrade old data in `loadTrips`) when the saved shape changes. */
export const STORAGE_VERSION = 1;

type Saved = { version: number; trips: Trip[] };

/**
 * Reads the saved trips. Empty, unreadable or wrongly shaped storage starts clean
 * (an empty list) instead of crashing the page.
 */
export function loadTrips(storage: Storage | undefined = safeStorage()): Trip[] {
  if (!storage) return [];
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return [];
  }
  if (!raw) return [];

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!isRecord(data) || data.version !== STORAGE_VERSION || !Array.isArray(data.trips)) {
    return [];
  }
  return data.trips.every(isTrip) ? data.trips : [];
}

/** Saves all trips. Returns false when the browser refuses (storage full or blocked). */
export function saveTrips(trips: Trip[], storage: Storage | undefined = safeStorage()): boolean {
  if (!storage) return false;
  const data: Saved = { version: STORAGE_VERSION, trips };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/** Some browsers throw on merely touching localStorage (blocked cookies, some private modes). */
function safeStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isString = (v: unknown): v is string => typeof v === 'string';
const isDateOrNull = (v: unknown) => v === null || isString(v);
const isCents = (v: unknown) => typeof v === 'number' && Number.isInteger(v);

function isPerson(v: unknown): v is Person {
  return (
    isRecord(v) &&
    isString(v.id) &&
    isString(v.name) &&
    typeof v.color === 'number' &&
    Number.isInteger(v.color)
  );
}

function isPlanItem(v: unknown): v is PlanItem {
  return (
    isRecord(v) &&
    isString(v.id) &&
    (v.kind === 'place' || v.kind === 'activity') &&
    isString(v.title) &&
    isDateOrNull(v.day) &&
    isString(v.note)
  );
}

function isCost(v: unknown): v is Cost {
  return (
    isRecord(v) &&
    isString(v.id) &&
    isString(v.what) &&
    isCents(v.amountCents) &&
    isString(v.paidBy) &&
    Array.isArray(v.joinedBy) &&
    v.joinedBy.every(isString) &&
    isString(v.date)
  );
}

function isPayback(v: unknown): v is Payback {
  return (
    isRecord(v) &&
    isString(v.id) &&
    isString(v.from) &&
    isString(v.to) &&
    isCents(v.amountCents) &&
    isString(v.date)
  );
}

function isTrip(v: unknown): v is Trip {
  return (
    isRecord(v) &&
    isString(v.id) &&
    isString(v.name) &&
    v.currency === 'EUR' &&
    isDateOrNull(v.startDate) &&
    isDateOrNull(v.endDate) &&
    Array.isArray(v.people) &&
    v.people.every(isPerson) &&
    Array.isArray(v.planItems) &&
    v.planItems.every(isPlanItem) &&
    Array.isArray(v.costs) &&
    v.costs.every(isCost) &&
    Array.isArray(v.paybacks) &&
    v.paybacks.every(isPayback) &&
    isString(v.createdAt)
  );
}
