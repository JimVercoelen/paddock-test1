// The rules for a cost (build plan › Rules): what it was, an amount above €0,
// who paid, and at least one person who joined. Amounts are typed in euro and
// kept in whole cents.
import type { Cost, Trip } from './trip';

export const MESSAGES = {
  noWhat: 'Say what the cost was',
  noAmount: 'Give the cost an amount',
  badAmount: 'Type an amount in euro, like 12.50',
  zeroAmount: 'The amount must be more than €0',
  noPayer: 'Pick who paid',
  nobodyJoined: 'Tick at least one person who joined',
} as const;

/** The largest amount accepted: €1,000,000. Keeps every sum a safe integer. */
export const MAX_AMOUNT_CENTS = 100_000_000;

export type AmountResult =
  | { ok: true; cents: number }
  | { ok: false; reason: 'empty' | 'bad' | 'zero' };

/**
 * Reads what was typed in the euro field as whole cents, without any
 * floating-point sums: "12" → 1200, "12.5" → 1250, "12,50" → 1250,
 * "€ 1,234.50" → 123450. More than two decimals, letters or a minus sign are
 * refused.
 */
export function parseEuro(text: string): AmountResult {
  let s = text.trim().replace(/^€\s*/, '').replace(/\s/g, '');
  if (!s) return { ok: false, reason: 'empty' };
  // "1,234.50": commas before a dot are thousands separators. Without a dot a
  // single comma is the decimal mark ("12,50"), as on many European phones;
  // "1,234" then has three decimals and is refused rather than guessed.
  if (s.includes('.') && s.includes(',')) {
    if (!/^\d{1,3}(,\d{3})+\.\d*$/.test(s)) return { ok: false, reason: 'bad' };
    s = s.replace(/,/g, '');
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  }
  const match = /^(\d*)(?:\.(\d{0,2}))?$/.exec(s);
  if (!match || (match[1] === '' && !match[2])) return { ok: false, reason: 'bad' };
  const whole = match[1] === '' ? 0 : Number(match[1]);
  const cents = whole * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents > MAX_AMOUNT_CENTS) return { ok: false, reason: 'bad' };
  if (cents === 0) return { ok: false, reason: 'zero' };
  return { ok: true, cents };
}

/** Cents as the euro field shows them when a cost is opened again: 1250 → "12.50". */
export function centsToInput(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

/** What the person filled in on the Add a cost screen. */
export interface CostDraft {
  what: string;
  amount: string;
  /** Friend id of who paid, or null when nobody is picked. */
  paidBy: string | null;
  /** Friend ids of who joined. */
  joinedBy: string[];
}

export interface CostErrors {
  what?: string;
  amount?: string;
  paidBy?: string;
  joinedBy?: string;
}

/** Who joined, in the trip's friend order: leftover cents go one each to the first of them. */
export function inFriendOrder(trip: Pick<Trip, 'friends'>, ids: readonly string[]): string[] {
  const picked = new Set(ids);
  return trip.friends.map((f) => f.id).filter((id) => picked.has(id));
}

/** Every refusal for the draft; `hasErrors` tells whether it can be saved. */
export function checkCostDraft(
  draft: CostDraft,
  trip: Pick<Trip, 'friends'>,
): CostErrors & { hasErrors: boolean } {
  const errors: CostErrors = {};
  if (!draft.what.trim()) errors.what = MESSAGES.noWhat;
  const amount = parseEuro(draft.amount);
  if (!amount.ok) {
    errors.amount =
      amount.reason === 'empty' ? MESSAGES.noAmount : amount.reason === 'zero' ? MESSAGES.zeroAmount : MESSAGES.badAmount;
  }
  const ids = new Set(trip.friends.map((f) => f.id));
  if (!draft.paidBy || !ids.has(draft.paidBy)) errors.paidBy = MESSAGES.noPayer;
  if (inFriendOrder(trip, draft.joinedBy).length === 0) errors.joinedBy = MESSAGES.nobodyJoined;
  const hasErrors = Boolean(errors.what || errors.amount || errors.paidBy || errors.joinedBy);
  return { ...errors, hasErrors };
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** The cost to save from a draft that passed `checkCostDraft`; keeps `id` when changing one. */
export function costFromDraft(draft: CostDraft, trip: Pick<Trip, 'friends'>, id?: string): Cost {
  const amount = parseEuro(draft.amount);
  if (!amount.ok || !draft.paidBy) throw new Error('The cost has refusals and cannot be saved');
  const joinedBy = inFriendOrder(trip, draft.joinedBy);
  if (joinedBy.length === 0) throw new Error('The cost has refusals and cannot be saved');
  return {
    id: id ?? newId(),
    what: draft.what.trim().replace(/\s+/g, ' '),
    amountCents: amount.cents,
    paidBy: draft.paidBy,
    joinedBy,
  };
}

/** The trip with this cost added, or swapped in place when one with its id exists. */
export function putCost(trip: Trip, cost: Cost): Trip {
  const at = trip.costs.findIndex((c) => c.id === cost.id);
  const costs = at === -1 ? [...trip.costs, cost] : trip.costs.map((c, i) => (i === at ? cost : c));
  return { ...trip, costs };
}

/** The trip without the cost with this id. */
export function removeCost(trip: Trip, costId: string): Trip {
  return { ...trip, costs: trip.costs.filter((c) => c.id !== costId) };
}

/** All costs together, in cents. */
export function tripTotal(trip: Pick<Trip, 'costs'>): number {
  return trip.costs.reduce((sum, c) => sum + (Number.isSafeInteger(c.amountCents) ? c.amountCents : 0), 0);
}
