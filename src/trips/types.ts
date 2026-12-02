/**
 * The trip data, as saved in browser storage (see the build plan's "Data and migrations").
 * Money is always whole cents of the trip's currency.
 */

/** Only euro for now; stored per trip so another currency can be added without changing old trips. */
export type Currency = 'EUR';

export type Person = {
  id: string;
  name: string;
  /** Index into the person colours (0–7). Fixed for life, so it never changes on another screen. */
  color: number;
};

export type PlanItem = {
  id: string;
  kind: 'place' | 'activity';
  title: string;
  /** A day as `yyyy-mm-dd`, or null for "No day yet". */
  day: string | null;
  note: string;
};

export type Cost = {
  id: string;
  what: string;
  amountCents: number;
  /** Person id of who paid. */
  paidBy: string;
  /** Person ids of who joined the cost. */
  joinedBy: string[];
  /** `yyyy-mm-dd` */
  date: string;
};

export type Payback = {
  id: string;
  /** Person id of who paid back. */
  from: string;
  /** Person id of who received it. */
  to: string;
  amountCents: number;
  /** `yyyy-mm-dd` */
  date: string;
};

export type Trip = {
  id: string;
  name: string;
  currency: Currency;
  /** `yyyy-mm-dd`, or null while the trip has no dates yet. */
  startDate: string | null;
  endDate: string | null;
  people: Person[];
  planItems: PlanItem[];
  costs: Cost[];
  paybacks: Payback[];
  /** ISO timestamp, for ordering the trip list. */
  createdAt: string;
};
