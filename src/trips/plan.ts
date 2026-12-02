import { cleanName, newId, type Result } from './trips';
import type { PlanItem, Trip } from './types';

export const MAX_TITLE_LENGTH = 100;
export const MAX_NOTE_LENGTH = 200;
/** The longest trip: a year. Also stops a half-typed year (0202-06-12) from listing thousands of days. */
export const MAX_TRIP_DAYS = 366;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_MS = 24 * 60 * 60 * 1000;

/** A plain day (`yyyy-mm-dd`) as a UTC date, so no timezone moves it; null when it isn't a real day. */
function toDate(day: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null;
  }
  return date;
}

function toDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Whole days from one real day to another. */
function daysBetween(from: string, to: string): number {
  return Math.round((toDate(to)!.getTime() - toDate(from)!.getTime()) / DAY_MS);
}

export function isDay(day: string): boolean {
  return toDate(day) !== null;
}

/** An empty field means "no date"; anything else must be a real day. */
function cleanDay(value: string | null): string | null | undefined {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return null;
  return isDay(trimmed) ? trimmed : undefined;
}

/** Why these dates can't be saved, or null when they can. Either date may be left empty. */
export function tripDatesError(start: string | null, end: string | null): string | null {
  const s = cleanDay(start);
  const e = cleanDay(end);
  if (s === undefined || e === undefined) return 'Pick a date from the calendar.';
  if (s && e && e < s) return 'The trip can’t end before it starts.';
  if (s && e && daysBetween(s, e) >= MAX_TRIP_DAYS) return 'A trip can last a year at most.';
  return null;
}

export function setTripDates(trip: Trip, start: string | null, end: string | null): Result {
  const error = tripDatesError(start, end);
  if (error) return { ok: false, error };
  return { ok: true, trip: { ...trip, startDate: cleanDay(start)!, endDate: cleanDay(end)! } };
}

/** Every day of the trip, first to last (at most MAX_TRIP_DAYS); empty until both dates are set. */
export function tripDays(trip: Pick<Trip, 'startDate' | 'endDate'>): string[] {
  const start = trip.startDate ? toDate(trip.startDate) : null;
  const end = trip.endDate ? toDate(trip.endDate) : null;
  if (!start || !end || end < start) return [];
  const days: string[] = [];
  for (let t = start.getTime(); t <= end.getTime() && days.length < MAX_TRIP_DAYS; t += DAY_MS) {
    days.push(toDay(new Date(t)));
  }
  return days;
}

/** "Sat 13" (a day chip). */
export function formatDayShort(day: string): string {
  const date = toDate(day);
  if (!date) return day;
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()}`;
}

/** "Sat 13 Jun" (a day's heading). */
export function formatDayLong(day: string): string {
  const date = toDate(day);
  if (!date) return day;
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

/** "2 Dec" (when a payback was made). */
export function formatDayMonth(day: string): string {
  const date = toDate(day);
  if (!date) return day;
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

/** "Fri 12 Jun – Sun 14 Jun 2026" (the Dates card); a year on both sides when they differ. */
export function formatDateRange(trip: Pick<Trip, 'startDate' | 'endDate'>): string {
  const start = trip.startDate ? toDate(trip.startDate) : null;
  const end = trip.endDate ? toDate(trip.endDate) : null;
  if (!start || !end) return 'No dates yet';
  const startYear = start.getUTCFullYear();
  const endYear = end.getUTCFullYear();
  const first = formatDayLong(trip.startDate!) + (startYear !== endYear ? ` ${startYear}` : '');
  if (trip.startDate === trip.endDate) return `${first} ${endYear}`;
  return `${first} – ${formatDayLong(trip.endDate!)} ${endYear}`;
}

export type PlanItemInput = {
  kind: PlanItem['kind'];
  title: string;
  day: string | null;
  note: string;
};

/** Why this plan item can't be saved, or null when it can. */
export function planItemError(input: PlanItemInput): string | null {
  const title = cleanName(input.title);
  if (!title) return 'Say what it is first.';
  if (title.length > MAX_TITLE_LENGTH) return `Keep it to ${MAX_TITLE_LENGTH} characters or fewer.`;
  if (input.note.trim().length > MAX_NOTE_LENGTH)
    return `Keep the note to ${MAX_NOTE_LENGTH} characters or fewer.`;
  if (input.day !== null && !isDay(input.day)) return 'Pick a day from the list.';
  return null;
}

function cleanItem(input: PlanItemInput): Omit<PlanItem, 'id'> {
  return {
    kind: input.kind,
    title: cleanName(input.title),
    day: input.day,
    note: input.note.trim(),
  };
}

export function addPlanItem(trip: Trip, input: PlanItemInput, id: string = newId()): Result {
  const error = planItemError(input);
  if (error) return { ok: false, error };
  return {
    ok: true,
    trip: { ...trip, planItems: [...trip.planItems, { id, ...cleanItem(input) }] },
  };
}

export function updatePlanItem(trip: Trip, itemId: string, input: PlanItemInput): Result {
  if (!trip.planItems.some((i) => i.id === itemId)) {
    return { ok: false, error: 'This item is no longer in the plan.' };
  }
  const error = planItemError(input);
  if (error) return { ok: false, error };
  return {
    ok: true,
    trip: {
      ...trip,
      planItems: trip.planItems.map((i) =>
        i.id === itemId ? { id: i.id, ...cleanItem(input) } : i,
      ),
    },
  };
}

export function deletePlanItem(trip: Trip, itemId: string): Trip {
  return { ...trip, planItems: trip.planItems.filter((i) => i.id !== itemId) };
}

export type PlanGroup = { day: string | null; items: PlanItem[] };

/**
 * Items grouped by day, earliest first, with "No day yet" (day null) last.
 * Within a day items keep the order they were added in.
 */
export function groupPlanItems(items: PlanItem[]): PlanGroup[] {
  const byDay = new Map<string | null, PlanItem[]>();
  for (const item of items) {
    const list = byDay.get(item.day);
    if (list) list.push(item);
    else byDay.set(item.day, [item]);
  }
  const days = [...byDay.keys()].filter((d): d is string => d !== null).sort();
  const groups: PlanGroup[] = days.map((day) => ({ day, items: byDay.get(day)! }));
  const noDay = byDay.get(null);
  if (noDay) groups.push({ day: null, items: noDay });
  return groups;
}
