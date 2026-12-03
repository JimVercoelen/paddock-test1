/** Balances and who pays whom. Pure functions: no storage, no screens; Settle up (TRIP-6) shows them. */

import type { Trip } from './model';
import { splitEqually } from './split';

export interface Balance {
  friendId: string;
  /** What this friend paid, in whole cents. */
  paidCents: number;
  /** This friend's equal share of the costs they joined, in whole cents. */
  shareCents: number;
  /** Paid minus share: above 0 gets back, below 0 owes, 0 is even. */
  netCents: number;
}

export interface Payment {
  from: string;
  to: string;
  cents: number;
}

/**
 * Each friend's balance, in the trip's friend order.
 * Every cost is split with splitEqually among those who joined it, in the trip's friend order,
 * so the leftover cents go one by one to whoever comes first in the trip, whatever order
 * the cost lists them in.
 * A cost whose payer is no longer on the trip, or that nobody on the trip joined, is left out
 * so the balances always add up to exactly 0.
 */
export function balances(trip: Trip): Balance[] {
  const order = trip.friends.map((f) => f.id);
  const paid = new Map<string, number>(order.map((id) => [id, 0]));
  const share = new Map<string, number>(order.map((id) => [id, 0]));

  for (const cost of trip.costs) {
    if (!paid.has(cost.paidBy)) continue;
    const joined = order.filter((id) => cost.joined.includes(id));
    if (joined.length === 0) continue;
    paid.set(cost.paidBy, (paid.get(cost.paidBy) ?? 0) + cost.amountCents);
    for (const s of splitEqually(cost.amountCents, joined)) {
      share.set(s.friendId, (share.get(s.friendId) ?? 0) + s.cents);
    }
  }

  return order.map((friendId) => {
    const paidCents = paid.get(friendId) ?? 0;
    const shareCents = share.get(friendId) ?? 0;
    return { friendId, paidCents, shareCents, netCents: paidCents - shareCents };
  });
}

/**
 * Who pays whom: the biggest debtor pays the biggest creditor as much as they can,
 * until everyone is even. Ties go to whoever comes first in the trip, so the list is
 * the same every time. At most one payment fewer than the number of people not even.
 */
export function settleUp(list: Balance[]): Payment[] {
  const open = list.map((b) => ({ id: b.friendId, net: b.netCents }));
  const payments: Payment[] = [];
  const biggest = (pick: (o: (typeof open)[number]) => number) =>
    open.reduce<(typeof open)[number] | null>((best, o) => {
      const v = pick(o);
      if (v <= 0) return best;
      return !best || v > pick(best) ? o : best;
    }, null);

  for (;;) {
    const debtor = biggest((o) => -o.net);
    const creditor = biggest((o) => o.net);
    if (!debtor || !creditor) break;
    const cents = Math.min(-debtor.net, creditor.net);
    payments.push({ from: debtor.id, to: creditor.id, cents });
    debtor.net += cents;
    creditor.net -= cents;
  }
  return payments;
}

/** True when nothing is owed: Settle up then says "Everyone is even". */
export function isEven(list: Balance[]): boolean {
  return list.every((b) => b.netCents === 0);
}
