// All trips live as one JSON value under one localStorage key.
export const storageKey = 'trips.v1';
const version = 1;

const isText = (s) => typeof s === 'string' && s.trim() !== '';

const isPerson = (p) => p && typeof p.id === 'string' && isText(p.name);

const isTrip = (t) =>
  t && typeof t.id === 'string' && isText(t.name) &&
  Array.isArray(t.people) && t.people.every(isPerson) && Array.isArray(t.costs);

// A missing or unreadable saved value starts as an empty list.
export const loadTrips = (storage) => {
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return [];
    const data = JSON.parse(raw);
    if (!data || data.version !== version || !Array.isArray(data.trips)) return [];
    return data.trips.filter(isTrip);
  } catch {
    return [];
  }
};

export const saveTrips = (storage, trips) => {
  try {
    storage.setItem(storageKey, JSON.stringify({ version, trips }));
  } catch (error) {
    console.log('Could not save the trips', error);
  }
};

const newId = () => crypto.randomUUID();

export const createStore = (storage) => {
  let trips = loadTrips(storage);
  const commit = (next) => {
    trips = next;
    saveTrips(storage, trips);
  };
  return {
    trips: () => trips,
    trip: (id) => trips.find((t) => t.id === id),
    addTrip: (name, names) => {
      const trip = { id: newId(), name, people: names.map((n) => ({ id: newId(), name: n })), costs: [] };
      commit([trip, ...trips]);
      return trip;
    },
    renameTrip: (id, name) => commit(trips.map((t) => (t.id === id ? { ...t, name } : t))),
    deleteTrip: (id) => commit(trips.filter((t) => t.id !== id)),
  };
};
