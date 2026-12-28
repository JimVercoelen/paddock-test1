export const TRIP_KEY = 'trip';

const isText = (value) => typeof value === 'string' && value.trim() !== '';

const isCost = (value, friendIds) =>
  isText(value?.id) &&
  isText(value.what) &&
  Number.isSafeInteger(value.cents) &&
  value.cents > 0 &&
  friendIds.includes(value.paidBy) &&
  Array.isArray(value.joined) &&
  value.joined.length > 0 &&
  value.joined.every((id) => friendIds.includes(id));

const isTrip = (value) =>
  isText(value?.name) &&
  Array.isArray(value.friends) &&
  value.friends.every((friend) => isText(friend?.id) && isText(friend?.name)) &&
  Array.isArray(value.costs) &&
  value.costs.every((cost) => isCost(cost, value.friends.map(({ id }) => id)));

// `storage` is looked up inside each try: a browser that blocks it throws on the lookup itself.

export const loadTrip = (storage = () => localStorage) => {
  try {
    // A trip kept before there were costs has none yet.
    const kept = { costs: [], ...JSON.parse(storage().getItem(TRIP_KEY)) };
    return isTrip(kept) ? kept : null;
  } catch {
    return null;
  }
};

// Keeps the trip, or erases it when there is none. Returns whether the browser did it.
export const saveTrip = (trip, storage = () => localStorage) => {
  try {
    if (trip) storage().setItem(TRIP_KEY, JSON.stringify(trip));
    else storage().removeItem(TRIP_KEY);
    return true;
  } catch {
    return false;
  }
};
