const key = 'trips.v1';

const looksLikeTrip = (value) =>
  Boolean(value) &&
  typeof value.name === 'string' &&
  typeof value.startsOn === 'string' &&
  typeof value.endsOn === 'string' &&
  [value.people, value.dayItems, value.costs].every(Array.isArray);

export const load = () => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return looksLikeTrip(value) ? value : null;
  } catch {
    return null;
  }
};

// False when the browser refuses to keep it (storage blocked or full).
export const save = (trip) => {
  try {
    localStorage.setItem(key, JSON.stringify(trip));
    return true;
  } catch {
    return false;
  }
};
