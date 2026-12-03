/** Splitting one cost equally in whole cents. Pure functions; TRIP-5 builds the balances on this. */

export interface Share {
  friendId: string;
  cents: number;
}

/**
 * Splits an amount equally among those who joined, in whole cents.
 * Leftover cents go one by one to those who joined, in the order given,
 * so the shares always add up to the amount exactly.
 */
export function splitEqually(amountCents: number, joined: string[]): Share[] {
  if (!Number.isInteger(amountCents)) throw new Error(`Amounts are whole cents, got ${amountCents}`);
  if (joined.length === 0) return [];
  const base = Math.floor(amountCents / joined.length);
  const leftover = amountCents - base * joined.length;
  return joined.map((friendId, i) => ({ friendId, cents: base + (i < leftover ? 1 : 0) }));
}

/** The smallest and biggest share of a split (equal when it divides evenly). */
export function shareRange(amountCents: number, people: number): { low: number; high: number } | null {
  if (people <= 0) return null;
  const low = Math.floor(amountCents / people);
  return { low, high: amountCents % people === 0 ? low : low + 1 };
}
