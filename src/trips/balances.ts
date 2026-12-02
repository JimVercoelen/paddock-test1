// Balances and settling up: what each person gets back or owes, the fewest-step list of who pays
// whom, and the paybacks that record a payment as done. Nothing here is stored except paybacks:
// balances and the payment list are worked out again from costs and paybacks every time.
import { splitCost } from './costs';
import { newId } from './trips';
import type { Payback, Trip } from './types';

/** One step in "Who pays whom". */
export type Payment = { from: string; to: string; amountCents: number };

/**
 * Each person's balance in cents: what they paid minus their shares, plus paybacks they made,
 * minus paybacks they received. Above zero gets back, below zero owes. Every person on the trip
 * has an entry (0 when they are on nothing); the balances always add up to zero.
 */
export function balances(trip: Trip): Map<string, number> {
  const result = new Map<string, number>(trip.people.map((p) => [p.id, 0]));
  const add = (id: string, cents: number) => result.set(id, (result.get(id) ?? 0) + cents);

  for (const cost of trip.costs) {
    add(cost.paidBy, cost.amountCents);
    for (const [id, share] of splitCost(cost.amountCents, cost.joinedBy)) add(id, -share);
  }
  for (const payback of trip.paybacks) {
    add(payback.from, payback.amountCents);
    add(payback.to, -payback.amountCents);
  }
  return result;
}

/**
 * Who pays whom: the biggest debtor pays the biggest creditor as much as settles one of them,
 * until everyone is at zero. Each step brings at least one person to zero, so there is at most
 * one payment fewer than the number of people. Ties go to whoever comes first on the trip, so
 * the list is the same every time for the same costs and paybacks.
 */
export function settleUp(trip: Trip, all: Map<string, number> = balances(trip)): Payment[] {
  const order = new Map<string, number>();
  [...all.keys()].forEach((id, i) => order.set(id, i));
  const left = new Map(all);
  const payments: Payment[] = [];

  const pick = (sign: 1 | -1): string | null => {
    let best: string | null = null;
    for (const [id, cents] of left) {
      if (cents * sign <= 0) continue;
      const bestCents = best === null ? 0 : left.get(best)! * sign;
      if (best === null || cents * sign > bestCents) best = id;
      else if (cents * sign === bestCents && order.get(id)! < order.get(best)!) best = id;
    }
    return best;
  };

  for (;;) {
    const debtor = pick(-1);
    const creditor = pick(1);
    if (debtor === null || creditor === null) break;
    const amountCents = Math.min(-left.get(debtor)!, left.get(creditor)!);
    payments.push({ from: debtor, to: creditor, amountCents });
    left.set(debtor, left.get(debtor)! + amountCents);
    left.set(creditor, left.get(creditor)! - amountCents);
  }
  return payments;
}

/** True when nobody gets back or owes anything. */
export function isSquare(all: Map<string, number>): boolean {
  return [...all.values()].every((cents) => cents === 0);
}

/** "Mark as paid": saves the payment as a payback, which moves both balances by its amount. */
export function markAsPaid(trip: Trip, payment: Payment, date: string, id: string = newId()): Trip {
  const payback: Payback = { id, ...payment, date };
  return { ...trip, paybacks: [...trip.paybacks, payback] };
}

/** "Undo" on a payback: removes it, so its payment comes back into "Who pays whom". */
export function undoPayback(trip: Trip, paybackId: string): Trip {
  return { ...trip, paybacks: trip.paybacks.filter((p) => p.id !== paybackId) };
}

/** The last one marked first. */
export function paybacksNewestFirst(paybacks: Payback[]): Payback[] {
  return [...paybacks].reverse();
}
