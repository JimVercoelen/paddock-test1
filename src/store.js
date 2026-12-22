import { areCosts } from './cost.js';
import { checkTrip, isValid } from './trip.js';

export const TRIP_KEY = 'trip';

const isTrip = (trip) => {
  const ids = trip.people.map((person) => person.id);
  return (
    isValid(checkTrip(trip)) &&
    ids.every((id) => Number.isSafeInteger(id) && id > 0) &&
    new Set(ids).size === ids.length &&
    areCosts(trip.costs, ids)
  );
};

const readKept = () => {
  try {
    return localStorage.getItem(TRIP_KEY);
  } catch {
    // The browser blocks storage, so nothing was ever kept; saving then says so.
    return null;
  }
};

// status: 'none' (nothing kept), 'kept' (with the trip) or 'unreadable'.
export const loadTrip = () => {
  const text = readKept();
  if (text === null) return { status: 'none' };
  try {
    const trip = JSON.parse(text);
    return isTrip(trip) ? { status: 'kept', trip } : { status: 'unreadable' };
  } catch {
    return { status: 'unreadable' };
  }
};

// Returns false when the browser couldn't keep the trip.
export const saveTrip = (trip) => {
  try {
    localStorage.setItem(TRIP_KEY, JSON.stringify(trip));
    return true;
  } catch {
    return false;
  }
};
