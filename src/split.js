// Splits whole cents equally. The first shares take the left-over cents, one each.
export const splitEqually = (cents, count) => {
  const share = Math.floor(cents / count);
  const leftOver = cents % count;
  return Array.from({ length: count }, (_, index) => share + (index < leftOver ? 1 : 0));
};

export const totalSpent = (costs) => costs.reduce((total, { cents }) => total + cents, 0);

// What each person paid, their share and the difference, in the order of the trip's list.
export const workOutBalances = ({ people, costs }) => {
  const rows = new Map(people.map(({ id, name }) => [id, { id, name, paid: 0, share: 0 }]));
  for (const { cents, paidBy, joined } of costs) {
    rows.get(paidBy).paid += cents;
    const joiners = people.filter(({ id }) => joined.includes(id));
    const shares = splitEqually(cents, joiners.length);
    joiners.forEach(({ id }, index) => {
      rows.get(id).share += shares[index];
    });
  }
  return [...rows.values()].map((row) => ({ ...row, balance: row.paid - row.share }));
};
