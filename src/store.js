export const TRIP_KEY = 'trip';

const isText = (value) => typeof value === 'string' && value.trim() !== '';

const isTrip = (value) =>
  isText(value?.name) &&
  Array.isArray(value.friends) &&
  value.friends.every((friend) => isText(friend?.id) && isText(friend?.name));

// `storage` is looked up inside each try: a browser that blocks it throws on the lookup itself.

export const loadTrip = (storage = () => localStorage) => {
  try {
    const kept = JSON.parse(storage().getItem(TRIP_KEY));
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
