// Who owes whom: splitting costs, each person's balance, and the fewest payments to settle up.
// Everything is in whole cents and worked out from the costs each time; nothing here is stored.

// Shares of one cost as [personId, cents] pairs: every joiner owes floor(amount / joiners),
// the payer carries the leftover cents. Joiners who are no longer in the trip are left out.
export const splitCost = (trip, cost) => {
  const joiners = trip.people.map((p) => p.id).filter((id) => cost.joinedBy.includes(id));
  if (!joiners.length) return [[cost.paidBy, cost.amountCents]];
  const each = Math.floor(cost.amountCents / joiners.length);
  const rest = cost.amountCents - each * joiners.length;
  const shares = joiners.map((id) => [id, each]);
  if (rest) {
    const payer = shares.find(([id]) => id === cost.paidBy);
    if (payer) payer[1] += rest;
    else shares.push([cost.paidBy, rest]);
  }
  return shares;
};

// Per person in the trip's order: { personId, name, paidCents, shareCents, balanceCents }.
// A positive balance gets money back, a negative one owes. All balances add up to zero.
export const balances = (trip) => {
  const rows = new Map(trip.people.map((p) => [p.id, { personId: p.id, name: p.name, paidCents: 0, shareCents: 0 }]));
  for (const cost of trip.costs) {
    const payer = rows.get(cost.paidBy);
    if (!payer) continue; // never happens: someone in a cost can't be removed
    payer.paidCents += cost.amountCents;
    for (const [id, cents] of splitCost(trip, cost)) rows.get(id).shareCents += cents;
  }
  return [...rows.values()].map((r) => ({ ...r, balanceCents: r.paidCents - r.shareCents }));
};

// The fewest payments that settle every balance: [{ from, to, cents }] with person ids.
// People are split into as many groups as possible whose balances add up to zero (an exact search,
// instant for 8 people); a group of k then settles in k - 1 payments, which is the fewest possible.
// Someone who is even is in no payment.
export const settle = (rows) => {
  const open = rows.filter((r) => r.balanceCents !== 0);
  const n = open.length;
  if (!n) return [];

  const full = (1 << n) - 1;
  const sum = new Array(full + 1).fill(0);
  for (let mask = 1; mask <= full; mask++) {
    const low = mask & -mask;
    sum[mask] = sum[mask ^ low] + open[31 - Math.clz32(low)].balanceCents;
  }

  // best[mask]: the most zero-sum groups that mask (itself adding up to zero) splits into.
  const best = new Map([[0, []]]);
  const groups = (mask) => {
    if (best.has(mask)) return best.get(mask);
    const low = mask & -mask;
    let found = [mask];
    const others = mask ^ low;
    // Every subset of the others; the group always holds the lowest person, so each split is tried once.
    for (let sub = others; ; sub = (sub - 1) & others) {
      const group = sub | low;
      if (group !== mask && sum[group] === 0) {
        const rest = groups(mask ^ group);
        if (rest.length + 1 > found.length) found = [group, ...rest];
      }
      if (sub === 0) break;
    }
    best.set(mask, found);
    return found;
  };

  const payments = [];
  for (const group of groups(full)) {
    const people = open.filter((_, i) => group & (1 << i)).map((r) => ({ id: r.personId, left: r.balanceCents }));
    // Biggest debt to biggest credit: each payment clears at least one person, the last clears two.
    for (;;) {
      const debtor = people.reduce((a, b) => (b.left < a.left ? b : a));
      const creditor = people.reduce((a, b) => (b.left > a.left ? b : a));
      if (debtor.left === 0 || creditor.left === 0) break;
      const cents = Math.min(-debtor.left, creditor.left);
      payments.push({ from: debtor.id, to: creditor.id, cents });
      debtor.left += cents;
      creditor.left -= cents;
    }
  }
  const order = new Map(rows.map((r, i) => [r.personId, i]));
  return payments.sort((a, b) => b.cents - a.cents || order.get(a.from) - order.get(b.from) || order.get(a.to) - order.get(b.to));
};
