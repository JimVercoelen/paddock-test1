// Splits the people into as many groups as possible whose balances add up to zero.
// A group of n people settles with n - 1 payments, so the most groups means the fewest payments.
// It looks at every combination of people once: at most 256 for a trip of 8.
const zeroGroups = (open) => {
  const size = 1 << open.length;
  const sums = new Array(size).fill(0);
  const most = new Array(size).fill(0);
  const last = new Array(size).fill(0);
  for (let set = 1; set < size; set += 1) {
    most[set] = -1;
    open.forEach(({ balance }, index) => {
      const rest = set & ~(1 << index);
      if (rest === set) return;
      sums[set] = sums[rest] + balance;
      if (most[rest] > most[set]) {
        most[set] = most[rest];
        last[set] = index;
      }
    });
    if (sums[set] === 0) most[set] += 1;
  }

  // Walks back from everyone: a new group starts wherever the people left add up to zero.
  const groups = [];
  for (let set = size - 1; set > 0; set &= ~(1 << last[set])) {
    if (sums[set] === 0) groups.push([]);
    groups.at(-1).push(open[last[set]]);
  }
  return groups;
};

const largest = (people) => people.reduce((most, person) => (person.left > most.left ? person : most));

const settleGroup = (group) => {
  const owing = group.filter(({ balance }) => balance < 0).map(({ name, balance }) => ({ name, left: -balance }));
  const owed = group.filter(({ balance }) => balance > 0).map(({ name, balance }) => ({ name, left: balance }));
  const payments = [];
  for (;;) {
    const from = largest(owing);
    const to = largest(owed);
    const cents = Math.min(from.left, to.left);
    if (cents === 0) return payments;
    payments.push({ from: from.name, to: to.name, cents });
    from.left -= cents;
    to.left -= cents;
  }
};

// The fewest payments that bring every balance to zero, the largest first.
export const settle = (balances) =>
  zeroGroups(balances.filter(({ balance }) => balance !== 0))
    .flatMap(settleGroup)
    .sort((a, b) => b.cents - a.cents);
