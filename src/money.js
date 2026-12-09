// Amounts are kept as whole cents; only the display turns them into euro.

export const amountMessages = {
  missing: 'Fill in an amount, like 12,50.',
  notPositive: 'The amount must be more than €0.',
  decimals: 'Use at most two decimals, like 12,50.',
};

// Turns "12,50", "12.50" or "12" into cents. Returns { cents } or { error }.
export const parseAmount = (text) => {
  const value = String(text ?? '').trim().replace(/^€\s*/, '');
  const match = value.match(/^(-?)(\d+)(?:[.,](\d+))?$/);
  if (!match) return { error: amountMessages.missing };
  const [, minus, whole, decimals = ''] = match;
  if (decimals.length > 2) return { error: amountMessages.decimals };
  const cents = Number(whole) * 100 + Number(decimals.padEnd(2, '0'));
  if (minus || cents <= 0) return { error: amountMessages.notPositive };
  if (!Number.isSafeInteger(cents)) return { error: amountMessages.missing };
  return { cents };
};

const euroText = (cents) => {
  const whole = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${whole},${String(cents % 100).padStart(2, '0')}`;
};

// 1250 → "€12,50"; 123450 → "€1.234,50".
export const formatCents = (cents) => `€${euroText(cents)}`;

// 1250 → "12,50", for putting a saved amount back in the field.
export const amountInput = (cents) => euroText(cents).replace(/\./g, '');

// Each person who joined owes this; the cents left over stay with the one who paid.
export const shareCents = (cents, joined) => (joined > 0 ? Math.floor(cents / joined) : 0);
