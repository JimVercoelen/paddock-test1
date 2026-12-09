import { costsOf } from './costCheck.js';
import { maxPeople, minPeople } from './newTripCheck.js';

// All trips live as one JSON value under one localStorage key.
export const storageKey = 'trips.v1';
const version = 1;

const isText = (s) => typeof s === 'string' && s.trim() !== '';

const isPerson = (p) => p && typeof p.id === 'string' && isText(p.name);

const isTrip = (t) =>
  t && typeof t.id === 'string' && isText(t.name) &&
  Array.isArray(t.people) && t.people.every(isPerson) && Array.isArray(t.costs);

const isCost = (c, ids) =>
  c && typeof c.id === 'string' && isText(c.what) &&
  Number.isSafeInteger(c.amountCents) && c.amountCents > 0 &&
  ids.has(c.paidBy) && Array.isArray(c.joinedBy) && c.joinedBy.length > 0 &&
  c.joinedBy.every((id) => ids.has(id));

// A cost that can't be read is left out instead of breaking the trip.
const cleanTrip = (t) => {
  const ids = new Set(t.people.map((p) => p.id));
  return { ...t, costs: t.costs.filter((c) => isCost(c, ids)) };
};

// A missing or unreadable saved value starts as an empty list.
export const loadTrips = (storage) => {
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return [];
    const data = JSON.parse(raw);
    if (!data || data.version !== version || !Array.isArray(data.trips)) return [];
    return data.trips.filter(isTrip).map(cleanTrip);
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
  const changeTrip = (id, change) => commit(trips.map((t) => (t.id === id ? change(t) : t)));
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

    addPerson: (tripId, name) => changeTrip(tripId, (t) =>
      (t.people.length >= maxPeople ? t : { ...t, people: [...t.people, { id: newId(), name }] })),
    renamePerson: (tripId, personId, name) => changeTrip(tripId, (t) =>
      ({ ...t, people: t.people.map((p) => (p.id === personId ? { ...p, name } : p)) })),
    // Refused while they paid for or joined a cost, or when it would leave fewer than 3.
    removePerson: (tripId, personId) => {
      const trip = trips.find((t) => t.id === tripId);
      if (!trip || trip.people.length <= minPeople || costsOf(trip, personId).length) return false;
      changeTrip(tripId, (t) => ({ ...t, people: t.people.filter((p) => p.id !== personId) }));
      return true;
    },

    addCost: (tripId, cost) => {
      const saved = { id: newId(), ...cost };
      changeTrip(tripId, (t) => ({ ...t, costs: [...t.costs, saved] }));
      return saved;
    },
    updateCost: (tripId, costId, cost) => changeTrip(tripId, (t) =>
      ({ ...t, costs: t.costs.map((c) => (c.id === costId ? { ...cost, id: costId } : c)) })),
    removeCost: (tripId, costId) => changeTrip(tripId, (t) =>
      ({ ...t, costs: t.costs.filter((c) => c.id !== costId) })),
  };
};
