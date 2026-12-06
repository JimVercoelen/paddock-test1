// Splitting one cost equally, in whole cents, among the friends who joined it.

export interface Share {
  friendId: string;
  cents: number;
}

/**
 * Splits a cost among who joined, in the order given. Every share is the
 * cost divided evenly, rounded down; the leftover cents are handed out one
 * each to the first listed, so the shares always add up to the exact cost and
 * nobody pays more than one cent more than anyone else.
 * 1000 among 3 → 334, 333, 333. 11 among 3 → 4, 4, 3.
 */
export function splitCost(amountCents: number, joinedBy: readonly string[]): Share[] {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    throw new RangeError(`A cost must be whole cents above 0, got ${amountCents}`);
  }
  if (joinedBy.length === 0) {
    throw new RangeError('A cost needs at least one person who joined');
  }
  if (new Set(joinedBy).size !== joinedBy.length) {
    throw new RangeError('The same person joined a cost twice');
  }

  const each = Math.floor(amountCents / joinedBy.length);
  const leftover = amountCents - each * joinedBy.length;
  return joinedBy.map((friendId, i) => ({
    friendId,
    cents: i < leftover ? each + 1 : each,
  }));
}
