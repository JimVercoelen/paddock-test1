// Who owes whom: balances per person and the fewest payments that settle them.
import { shareCents } from './money.js';

// What each person owes for one cost: an equal share for everyone who joined;
// the cents that don't divide stay with the one who paid. Returns { personId: cents }.
export const splitCost = (cost) => {
  const share = shareCents(cost.amountCents, cost.joinedBy.length);
  const owed = {};
  for (const id of cost.joinedBy) owed[id] = (owed[id] ?? 0) + share;
  const leftover = cost.amountCents - share * cost.joinedBy.length;
  if (leftover) owed[cost.paidBy] = (owed[cost.paidBy] ?? 0) + leftover;
  return owed;
};

// Per person, in the order of the people: what they paid minus what they owe.
// Plus means they get money back, minus means they owe. Always adds up to 0.
export const balances = (trip) => {
  const total = new Map(trip.people.map((p) => [p.id, 0]));
  for (const cost of trip.costs) {
    if (total.has(cost.paidBy)) total.set(cost.paidBy, total.get(cost.paidBy) + cost.amountCents);
    for (const [id, cents] of Object.entries(splitCost(cost))) {
      if (total.has(id)) total.set(id, total.get(id) - cents);
    }
  }
  return trip.people.map((p) => ({ personId: p.id, cents: total.get(p.id) }));
};

// The most groups whose balances add up to 0: each group needs one payment fewer
// than its people, so the most groups gives the fewest payments. Exact search over
// subsets; with at most 8 people that is instant.
const zeroGroups = (amounts) => {
  const n = amounts.length;
  const full = (1 << n) - 1;
  const sum = new Array(full + 1).fill(0);
  for (let mask = 1; mask <= full; mask += 1) {
    const low = mask & -mask;
    sum[mask] = sum[mask ^ low] + amounts[31 - Math.clz32(low)];
  }
  const best = new Array(full + 1).fill(-1);
  const pick = new Array(full + 1).fill(0);
  best[0] = 0;
  for (let mask = 1; mask <= full; mask += 1) {
    if (sum[mask] !== 0) continue;
    const low = mask & -mask;
    const rest = mask ^ low;
    // Every subset of the rest, plus the lowest person, is a candidate group.
    for (let sub = rest; ; sub = (sub - 1) & rest) {
      const group = sub | low;
      if (sum[group] === 0 && best[mask ^ group] >= 0 && best[mask ^ group] + 1 > best[mask]) {
        best[mask] = best[mask ^ group] + 1;
        pick[mask] = group;
      }
      if (sub === 0) break;
    }
  }
  const groups = [];
  for (let mask = full; mask; mask ^= pick[mask]) groups.push(pick[mask]);
  return groups;
};

// Inside one group: the one who owes most pays the one who gets most back, until
// everyone is even. Ties go to whoever comes first in the people.
const settleGroup = (members) => {
  const left = members.map((m) => ({ ...m }));
  const payments = [];
  for (;;) {
    const byMost = (sign) => left
      .filter((m) => Math.sign(m.cents) === sign)
      .sort((a, b) => Math.abs(b.cents) - Math.abs(a.cents) || a.order - b.order)[0];
    const from = byMost(-1);
    const to = byMost(1);
    if (!from || !to) return payments;
    const cents = Math.min(-from.cents, to.cents);
    payments.push({ from: from.personId, to: to.personId, cents, fromOrder: from.order, toOrder: to.order });
    from.cents += cents;
    to.cents -= cents;
  }
};

// The fewest payments that bring every balance to 0, biggest first.
// The same balances always give the same payments.
export const settlePayments = (list) => {
  const open = list.map((b, order) => ({ ...b, order })).filter((b) => b.cents !== 0);
  if (!open.length) return [];
  const payments = zeroGroups(open.map((b) => b.cents))
    .flatMap((group) => settleGroup(open.filter((_, i) => group & (1 << i))));
  return payments
    .sort((a, b) => b.cents - a.cents || a.fromOrder - b.fromOrder || a.toOrder - b.toOrder)
    .map(({ from, to, cents }) => ({ from, to, cents }));
};
