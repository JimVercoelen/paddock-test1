// Shared costs: reading an amount the way people type it, the equal split per cost, and adding,
// editing and deleting costs. All money is whole cents of the trip's currency.
import { isDay } from './plan';
import { cleanName, newId, type Result } from './trips';
import type { Cost, Person, Trip } from './types';

export const MAX_WHAT_LENGTH = 100;
/** €1,000,000.00: far above any weekend, and keeps every total a safe whole number. */
export const MAX_AMOUNT_CENTS = 100_000_000;

/**
 * Reads an amount as typed into the form: "12,50", "12.50", "12,5", "12", "€ 12.50".
 * Comma and dot both mark the cents; thousand separators are not read (1.234,50 is refused),
 * so a typo never turns into a much larger amount. Returns whole cents, or null when unreadable.
 */
export function parseAmount(text: string): number | null {
  const clean = text.replace(/\s/g, '').replace(/^€/, '');
  const match = /^(\d+)(?:[.,](\d{0,2}))?$/.exec(clean) ?? /^()[.,](\d{1,2})$/.exec(clean);
  if (!match) return null;
  const euros = Number(match[1] || '0');
  const cents = Number((match[2] ?? '').padEnd(2, '0'));
  const total = euros * 100 + cents;
  return Number.isSafeInteger(total) ? total : null;
}

/** Cents as the amount field shows them when editing: "96.00", no currency sign. */
export function amountInputText(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

/**
 * Splits a cost equally among the people who joined it, to the cent.
 * The leftover cents go one each to the first people on it, so the shares always add up to the
 * amount (€10.00 over 3: 3.34, 3.33, 3.33). The order is the order of `joinedBy` as given.
 */
export function splitCost(amountCents: number, joinedBy: string[]): Map<string, number> {
  const shares = new Map<string, number>();
  const n = joinedBy.length;
  if (n === 0) return shares;
  const base = Math.floor(amountCents / n);
  const leftover = amountCents - base * n;
  joinedBy.forEach((id, i) => shares.set(id, base + (i < leftover ? 1 : 0)));
  return shares;
}

/** `ids` in the trip's people order (who gets a leftover cent never depends on tick order). */
export function inPeopleOrder(people: Person[], ids: Iterable<string>): string[] {
  const set = new Set(ids);
  return people.filter((p) => set.has(p.id)).map((p) => p.id);
}

export type CostInput = {
  what: string;
  /** As typed: "12,50". */
  amount: string;
  paidBy: string | null;
  joinedBy: string[];
  date: string;
};

export type CostField = 'what' | 'amount' | 'paidBy' | 'joinedBy' | 'date';
export type CostErrors = Partial<Record<CostField, string>>;

/** What is wrong with this cost, per field; an empty object when it can be saved. */
export function costErrors(trip: Trip, input: CostInput): CostErrors {
  const errors: CostErrors = {};
  const ids = new Set(trip.people.map((p) => p.id));

  const what = cleanName(input.what);
  if (!what) errors.what = 'Say what it was for.';
  else if (what.length > MAX_WHAT_LENGTH)
    errors.what = `Keep it to ${MAX_WHAT_LENGTH} characters or fewer.`;

  const cents = parseAmount(input.amount);
  if (!input.amount.trim() || cents === 0 || /^\s*-/.test(input.amount))
    errors.amount = 'Enter an amount above €0.00';
  else if (cents === null) errors.amount = 'Enter an amount like 12.50';
  else if (cents > MAX_AMOUNT_CENTS) errors.amount = 'Enter an amount up to €1000000.00';

  if (!input.paidBy || !ids.has(input.paidBy)) errors.paidBy = 'Pick who paid';

  if (!input.joinedBy.some((id) => ids.has(id)))
    errors.joinedBy = 'Tick at least one person who joined';

  if (!isDay(input.date.trim())) errors.date = 'Pick a date';

  return errors;
}

function toCost(trip: Trip, id: string, input: CostInput): Cost {
  return {
    id,
    what: cleanName(input.what),
    amountCents: parseAmount(input.amount)!,
    paidBy: input.paidBy!,
    joinedBy: inPeopleOrder(trip.people, input.joinedBy),
    date: input.date.trim(),
  };
}

export type CostResult = Result | { ok: false; error: string; errors: CostErrors };

function invalid(errors: CostErrors): CostResult | null {
  const n = Object.keys(errors).length;
  if (n === 0) return null;
  const error = n === 1 ? 'Fix 1 thing to save this cost.' : `Fix ${n} things to save this cost.`;
  return { ok: false, error, errors };
}

export function addCost(trip: Trip, input: CostInput, id: string = newId()): CostResult {
  const bad = invalid(costErrors(trip, input));
  if (bad) return bad;
  return { ok: true, trip: { ...trip, costs: [...trip.costs, toCost(trip, id, input)] } };
}

export function updateCost(trip: Trip, costId: string, input: CostInput): CostResult {
  if (!trip.costs.some((c) => c.id === costId)) {
    return { ok: false, error: 'This cost is no longer on the trip.' };
  }
  const bad = invalid(costErrors(trip, input));
  if (bad) return bad;
  return {
    ok: true,
    trip: {
      ...trip,
      costs: trip.costs.map((c) => (c.id === costId ? toCost(trip, costId, input) : c)),
    },
  };
}

export function deleteCost(trip: Trip, costId: string): Trip {
  return { ...trip, costs: trip.costs.filter((c) => c.id !== costId) };
}

/** Newest date first; on the same date, the one added last first. */
export function costsNewestFirst(costs: Cost[]): Cost[] {
  return costs
    .map((cost, index) => ({ cost, index }))
    .sort((a, b) =>
      a.cost.date === b.cost.date ? b.index - a.index : a.cost.date < b.cost.date ? 1 : -1,
    )
    .map(({ cost }) => cost);
}

/** "Everyone" when every person on the trip joined; otherwise their names in the trip's order. */
export function joinedLabel(trip: Trip, cost: Cost): string {
  const joined = trip.people.filter((p) => cost.joinedBy.includes(p.id));
  if (joined.length === trip.people.length && joined.length > 1) return 'Everyone';
  return joined.map((p) => p.name).join(', ');
}

/** Today as a plain day (`yyyy-mm-dd`) in the phone's own timezone: a new cost's date. */
export function today(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
