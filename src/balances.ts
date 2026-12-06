// Each friend's balance: what they paid minus their shares, worked out from all costs.

import { splitCost } from './split';
import type { Cost, Trip } from './trip';

export interface Balance {
  friendId: string;
  /** Total of the costs this friend paid. */
  paidCents: number;
  /** Total of this friend's shares in the costs they joined. */
  shareCents: number;
  /** Paid minus shares: above 0 is owed money, below 0 owes money. */
  balanceCents: number;
}

/** A cost the sums can use: a valid amount, and only friends of this trip. */
function isUsable(cost: Cost, friendIds: ReadonlySet<string>): boolean {
  return (
    Number.isSafeInteger(cost.amountCents) &&
    cost.amountCents > 0 &&
    friendIds.has(cost.paidBy) &&
    cost.joinedBy.length > 0 &&
    new Set(cost.joinedBy).size === cost.joinedBy.length &&
    cost.joinedBy.every((id) => friendIds.has(id))
  );
}

/**
 * One balance per friend, in the trip's friend order. All balances together
 * add up to zero. A cost that can't be split (broken saved data: no amount,
 * nobody joined, a friend who isn't on the trip) is left out as a whole, so
 * the sums stay even instead of crashing the page.
 */
export function tripBalances(trip: Trip): Balance[] {
  const friendIds = new Set(trip.friends.map((f) => f.id));
  const paid = new Map<string, number>();
  const share = new Map<string, number>();

  for (const cost of trip.costs) {
    if (!isUsable(cost, friendIds)) continue;
    paid.set(cost.paidBy, (paid.get(cost.paidBy) ?? 0) + cost.amountCents);
    for (const s of splitCost(cost.amountCents, cost.joinedBy)) {
      share.set(s.friendId, (share.get(s.friendId) ?? 0) + s.cents);
    }
  }

  return trip.friends.map((f) => {
    const paidCents = paid.get(f.id) ?? 0;
    const shareCents = share.get(f.id) ?? 0;
    return { friendId: f.id, paidCents, shareCents, balanceCents: paidCents - shareCents };
  });
}
