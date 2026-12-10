// Amounts are whole cents everywhere inside the app.

// Reads a typed amount: "12,50", "12.50", "€ 12" and "12" all work.
// Returns { ok: true, cents } or { ok: false, error } with the message to show.
export const parseAmount = (text) => {
  const typed = String(text ?? '')
    .replace(/\s/g, '')
    .replace(/^€/, '');
  if (!typed) return { ok: false, error: 'Fill in the amount, like 12.50.' };
  if (typed.startsWith('-')) return { ok: false, error: 'Use an amount above zero.' };
  const match = typed.match(/^(\d+)(?:[.,](\d*))?$/);
  if (!match) return { ok: false, error: 'Use only numbers, like 12.50.' };
  const [, whole, decimals = ''] = match;
  if (decimals.length > 2) return { ok: false, error: 'Use cents at most, like 12.50.' };
  const cents = Number(whole) * 100 + Number(decimals.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents)) return { ok: false, error: 'That amount is too large.' };
  if (cents === 0) return { ok: false, error: 'Use an amount above zero.' };
  return { ok: true, cents };
};

// 128475 → "€1,284.75"
export const formatCents = (cents) => {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}€${whole}.${String(abs % 100).padStart(2, '0')}`;
};

// 9000 → "90.00": the amount as it goes back into the field when a cost is changed.
export const centsToInput = (cents) => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
