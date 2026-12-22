const MAX_CENTS = 99_999_999;

export const formatAmount = (cents) => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;

export const formatEuros = (cents) => `€${formatAmount(cents)}`;

// With its sign: "+€12.50", "−€12.50", or "€0.00".
export const formatBalance = (cents) => {
  const sign = cents > 0 ? '+' : '−';
  return cents === 0 ? formatEuros(0) : `${sign}${formatEuros(Math.abs(cents))}`;
};

// Reads a typed amount: { cents }, or { error } with what to fix.
export const parseAmount = (text) => {
  const match = /^(-?)(\d*)(?:[.,](\d*))?$/.exec(text.trim().replace(/^€\s*/, ''));
  const [, minus, whole, decimals = ''] = match ?? [];
  if (!whole && !decimals) return { error: 'Type the amount, like 12.50.' };
  if (decimals.length > 2) return { error: 'Use at most two decimals, like 12.35.' };
  const cents = Number(whole) * 100 + Number(decimals.padEnd(2, '0'));
  if (minus || cents === 0) return { error: 'The amount must be more than €0.00.' };
  if (cents > MAX_CENTS) return { error: `The amount can be at most ${formatEuros(MAX_CENTS)}.` };
  return { cents };
};

export const isAmount = (cents) => Number.isInteger(cents) && cents > 0 && cents <= MAX_CENTS;
