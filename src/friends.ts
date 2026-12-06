// The rules for a trip's name and its friends (build plan › Rules):
// a name, 3 to 8 friends, no two friends with the same name, and nobody
// removed while a cost involves them.
import type { Friend, Trip } from './trip';

export const MIN_FRIENDS = 3;
export const MAX_FRIENDS = 8;

export const MESSAGES = {
  noName: 'Give the trip a name',
  tooFew: `A trip needs at least ${MIN_FRIENDS} friends`,
  tooMany: `${MAX_FRIENDS} friends is the most for a trip`,
  sameName: 'Two friends have this name',
  blankInCost: 'This friend is in a cost: give them a name',
} as const;

/** What the person typed on the Trip and friends screen. */
export interface TripDraft {
  name: string;
  /** One row per friend; `id` is set for friends already saved in the trip. */
  friends: { id?: string; name: string }[];
}

export interface DraftErrors {
  name?: string;
  /** Under the friends list: too few or too many. */
  friends?: string;
  /** Per friend row (same index as the draft): a name used twice. */
  rows: (string | undefined)[];
}

/** Names compare without caring about capitals or extra spaces: "Sam" = " sam ". */
export function sameNameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

/** The rows that count as friends: blank rows are left out. */
function filledRows(draft: TripDraft): number[] {
  return draft.friends.flatMap((f, i) => (f.name.trim() ? [i] : []));
}

/**
 * Every refusal for the draft; `hasErrors` tells whether it can be saved.
 * `trip` is the saved trip being changed: a friend a cost involves can't be
 * left blank (a blank row would drop them).
 */
export function checkDraft(
  draft: TripDraft,
  trip: Pick<Trip, 'costs'> | null = null,
): DraftErrors & { hasErrors: boolean } {
  const errors: DraftErrors = { rows: draft.friends.map(() => undefined) };
  if (!draft.name.trim()) errors.name = MESSAGES.noName;

  const filled = filledRows(draft);
  if (filled.length < MIN_FRIENDS) errors.friends = MESSAGES.tooFew;
  else if (filled.length > MAX_FRIENDS) errors.friends = MESSAGES.tooMany;

  const seen = new Map<string, number[]>();
  for (const i of filled) {
    const key = sameNameKey(draft.friends[i].name);
    seen.set(key, [...(seen.get(key) ?? []), i]);
  }
  for (const rows of seen.values()) {
    if (rows.length > 1) for (const i of rows) errors.rows[i] = MESSAGES.sameName;
  }
  draft.friends.forEach((f, i) => {
    if (f.id && !f.name.trim() && costsInvolving(trip, f.id) > 0) errors.rows[i] = MESSAGES.blankInCost;
  });

  const hasErrors = Boolean(errors.name || errors.friends || errors.rows.some(Boolean));
  return { ...errors, hasErrors };
}

/** How many costs a friend is in, as payer or as one who joined. */
export function costsInvolving(trip: Pick<Trip, 'costs'> | null, friendId: string): number {
  if (!trip) return 0;
  return trip.costs.filter((c) => c.paidBy === friendId || c.joinedBy.includes(friendId)).length;
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * The trip to save from a draft that passed `checkDraft`. Saved friends keep
 * their id (so their costs stay theirs), new ones get a fresh id, costs stay as
 * they were. Throws if the draft would drop a friend a cost involves.
 */
export function tripFromDraft(draft: TripDraft, previous: Trip | null): Trip {
  const friends: Friend[] = draft.friends
    .filter((f) => f.name.trim())
    .map((f) => ({ id: f.id ?? newId(), name: f.name.trim().replace(/\s+/g, ' ') }));
  const costs = previous?.costs ?? [];
  const kept = new Set(friends.map((f) => f.id));
  for (const old of previous?.friends ?? []) {
    if (!kept.has(old.id) && costsInvolving(previous, old.id) > 0) {
      throw new Error(`${old.name} is in a cost and can't be removed`);
    }
  }
  return { name: draft.name.trim(), friends, costs };
}
