// The one trip the page keeps, as saved in the browser on this device.
// Money is always whole cents, never decimal euro.

export interface Friend {
  id: string;
  name: string;
}

export interface Cost {
  id: string;
  what: string;
  amountCents: number;
  /** Friend id of who paid. */
  paidBy: string;
  /** Friend ids of who joined, in order: leftover cents go one each to the first. */
  joinedBy: string[];
}

export interface Trip {
  name: string;
  friends: Friend[];
  costs: Cost[];
}

function isFriend(value: unknown): value is Friend {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && typeof v.name === 'string';
}

function isCost(value: unknown): value is Cost {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.what === 'string' &&
    Number.isSafeInteger(v.amountCents) &&
    typeof v.paidBy === 'string' &&
    Array.isArray(v.joinedBy) &&
    v.joinedBy.every((id) => typeof id === 'string')
  );
}

/** True when the value has the shape of a saved trip. */
export function isTrip(value: unknown): value is Trip {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.name === 'string' &&
    Array.isArray(v.friends) &&
    v.friends.every(isFriend) &&
    Array.isArray(v.costs) &&
    v.costs.every(isCost)
  );
}
