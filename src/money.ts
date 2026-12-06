// Money is kept in whole cents and always shown as € with two decimals: €80.20.

const euro = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 8020 → "€80.20", 123450 → "€1,234.50", -4200 → "-€42.00". */
export function formatEuro(cents: number): string {
  if (!Number.isSafeInteger(cents)) {
    throw new RangeError(`Money must be whole cents, got ${cents}`);
  }
  // Format from integer parts so no floating-point rounding can creep in.
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100);
  const rest = abs % 100;
  const formatted = euro.format(whole).replace(/\.00$/, '') + '.' + String(rest).padStart(2, '0');
  return sign + formatted;
}
