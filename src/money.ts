import type { Currency } from './trips/types';

const SYMBOLS: Record<Currency, string> = { EUR: '€' };

/**
 * Money as the design shows it: the currency symbol and always two decimals (€0.00, €793.10).
 * Works on whole cents, so no float rounding creeps in.
 */
export function formatMoney(cents: number, currency: Currency = 'EUR'): string {
  const sign = cents < 0 ? '−' : '';
  const abs = Math.abs(Math.round(cents));
  const euros = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, '0');
  return `${sign}${SYMBOLS[currency]}${euros}.${rest}`;
}
