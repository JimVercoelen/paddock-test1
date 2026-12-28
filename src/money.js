// Amounts are whole cents everywhere. At most 9 digits before the cents, so totals stay exact.
const AMOUNT = /^(\d{1,9})(?:[.,](\d{1,2}))?$/;

// The typed amount in cents, or null when it isn't an amount above zero.
export const readEuro = (typed) => {
  const [, euros, cents = ''] = typed.trim().match(AMOUNT) ?? [];
  return Number(euros) * 100 + Number(cents.padEnd(2, '0')) || null;
};

export const plainEuro = (cents) => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;

export const showEuro = (cents) => `€${plainEuro(cents)}`;
