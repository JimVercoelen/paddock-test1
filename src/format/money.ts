import type { Currency } from '../trip/model';

const SYMBOLS: Record<Currency, string> = { EUR: '€' };

/**
 * Formats whole cents the agreed way: "€ 1.234,56"
 * (symbol, a space, dots between thousands, a comma before the cents).
 * Negative amounts get a leading minus: "-€ 12,50".
 */
export function formatAmount(cents: number, currency: Currency = 'EUR'): string {
  if (!Number.isInteger(cents)) {
    throw new Error(`Amounts are whole cents, got ${cents}`);
  }
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const euros = Math.floor(abs / 100).toString();
  const rest = (abs % 100).toString().padStart(2, '0');
  const grouped = euros.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${SYMBOLS[currency]} ${grouped},${rest}`;
}
