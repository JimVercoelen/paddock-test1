// Settle up: the fewest payments that bring every balance to zero.
//
// With n people who are not even, the fewest payments is n minus the largest
// number of groups they can be split into where each group adds up to zero
// (each such group of k people settles with k - 1 payments, and never fewer).
// The search looks at every subset of those people: 2^n, at most 256 for the
// 8 friends a trip allows, which is instant.

export interface Payment {
  from: string;
  to: string;
  amountCents: number;
}

export interface BalanceLike {
  friendId: string;
  balanceCents: number;
}

/** Above this many people who are not even, the exact search gets slow. */
const MAX_PEOPLE = 20;

/**
 * The fewest payments that make everyone even, e.g. Sam pays Lou 4200.
 * `from` owes (balance below 0), `to` is owed (balance above 0). Payments are
 * listed group by group, in the order the friends are given.
 */
export function settleUp(balances: readonly BalanceLike[]): Payment[] {
  let total = 0;
  for (const b of balances) {
    if (!Number.isSafeInteger(b.balanceCents)) {
      throw new RangeError(`Balances must be whole cents, got ${b.balanceCents}`);
    }
    total += b.balanceCents;
  }
  if (total !== 0) {
    throw new RangeError(`Balances must add up to zero, got ${total}`);
  }

  const open = balances.filter((b) => b.balanceCents !== 0);
  const n = open.length;
  if (n === 0) return [];
  if (n > MAX_PEOPLE) {
    throw new RangeError(`Settle up handles at most ${MAX_PEOPLE} people who are not even, got ${n}`);
  }

  const full = (1 << n) - 1;

  // sum[mask]: the balances of the people in mask added up.
  const sum = new Array<number>(full + 1).fill(0);
  for (let mask = 1; mask <= full; mask++) {
    const low = mask & -mask;
    sum[mask] = sum[mask ^ low] + open[31 - Math.clz32(low)].balanceCents;
  }

  // groups[mask]: the most zero-sum groups the people in mask can be split into,
  // counted along one order of adding people; best[mask] is the person added last.
  const groups = new Array<number>(full + 1).fill(0);
  const best = new Array<number>(full + 1).fill(-1);
  for (let mask = 1; mask <= full; mask++) {
    let most = -1;
    for (let i = 0; i < n; i++) {
      const bit = 1 << i;
      if (!(mask & bit)) continue;
      if (groups[mask ^ bit] > most) {
        most = groups[mask ^ bit];
        best[mask] = i;
      }
    }
    groups[mask] = most + (sum[mask] === 0 ? 1 : 0);
  }

  // Walk back from everyone: each time the people left add up to zero, the
  // people taken off since the last such point form one group.
  const found: number[][] = [];
  let current: number[] = [];
  let mask = full;
  while (mask) {
    if (sum[mask] === 0 && current.length > 0) {
      found.push(current);
      current = [];
    }
    const i = best[mask];
    current.push(i);
    mask ^= 1 << i;
  }
  found.push(current);

  const ordered = found
    .map((g) => g.sort((a, b) => a - b))
    .sort((a, b) => a[0] - b[0]);

  return ordered.flatMap((g) => settleGroup(g.map((i) => open[i])));
}

/**
 * Settles one group that adds up to zero with at most one payment fewer than
 * its size: each time the biggest debtor pays the biggest creditor, which
 * evens out at least one of them.
 */
function settleGroup(group: readonly BalanceLike[]): Payment[] {
  const left = group.map((b) => ({ friendId: b.friendId, cents: b.balanceCents }));
  const payments: Payment[] = [];
  for (;;) {
    let debtor: (typeof left)[number] | undefined;
    let creditor: (typeof left)[number] | undefined;
    for (const p of left) {
      if (p.cents < 0 && (!debtor || p.cents < debtor.cents)) debtor = p;
      if (p.cents > 0 && (!creditor || p.cents > creditor.cents)) creditor = p;
    }
    if (!debtor || !creditor) return payments;
    const amountCents = Math.min(-debtor.cents, creditor.cents);
    payments.push({ from: debtor.friendId, to: creditor.friendId, amountCents });
    debtor.cents += amountCents;
    creditor.cents -= amountCents;
  }
}
