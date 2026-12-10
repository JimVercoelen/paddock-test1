export const MIN_PEOPLE = 3;
export const MAX_PEOPLE = 8;

const sameName = (a, b) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

const twiceMessage = (name) => `${name.trim()} is in twice. Give everyone their own name.`;

// Checks the Start a trip form. `names` is every name field as typed; blank ones are ignored.
// Returns { ok, errors: { name, people: [message or null per field], group } }.
export const validateNewTrip = ({ name, names }) => {
  const errors = { name: null, people: names.map(() => null), group: null };
  if (!name.trim()) errors.name = 'Give the trip a name.';

  const filled = names.map((n, i) => ({ n, i })).filter(({ n }) => n.trim());
  filled.forEach(({ n, i }, k) => {
    if (filled.slice(0, k).some((earlier) => sameName(earlier.n, n))) errors.people[i] = twiceMessage(n);
  });

  if (filled.length < MIN_PEOPLE) {
    const message = `Add at least ${MIN_PEOPLE} people.`;
    const firstBlank = names.findIndex((n) => !n.trim());
    if (firstBlank >= 0) errors.people[firstBlank] = message;
    else errors.group = message;
  } else if (filled.length > MAX_PEOPLE) {
    errors.group = `A trip has at most ${MAX_PEOPLE} people.`;
  }

  const ok = !errors.name && !errors.group && errors.people.every((m) => !m);
  return { ok, errors };
};

export const createTrip = ({ name, names }, newId = () => crypto.randomUUID(), now = () => new Date()) => ({
  id: newId(),
  name: name.trim(),
  createdAt: now().toISOString(),
  people: names.filter((n) => n.trim()).map((n) => ({ id: newId(), name: n.trim() })),
  costs: [],
});

export const isInCost = (trip, personId) =>
  trip.costs.some((c) => c.paidBy === personId || (Array.isArray(c.joinedBy) && c.joinedBy.includes(personId)));

// Checks a name for someone added (personId null) or renamed. Returns a message or null.
export const checkPersonName = (trip, name, personId = null) => {
  if (!name.trim()) return 'Give them a name.';
  if (personId === null && trip.people.length >= MAX_PEOPLE) return `A trip has at most ${MAX_PEOPLE} people.`;
  if (trip.people.some((p) => p.id !== personId && sameName(p.name, name))) {
    return `${name.trim()} is already in this trip. Give everyone their own name.`;
  }
  return null;
};

// Why someone can't be removed, or null when they can.
export const removeBlocker = (trip, personId) => {
  const person = trip.people.find((p) => p.id === personId);
  if (!person) return null;
  if (isInCost(trip, personId)) return `${person.name} is in a cost, so they can't be removed.`;
  if (trip.people.length <= MIN_PEOPLE) return `A trip needs at least ${MIN_PEOPLE} people.`;
  return null;
};

export const addPerson = (trip, name, newId = () => crypto.randomUUID()) => ({
  ...trip,
  people: [...trip.people, { id: newId(), name: name.trim() }],
});

export const renamePerson = (trip, personId, name) => ({
  ...trip,
  people: trip.people.map((p) => (p.id === personId ? { ...p, name: name.trim() } : p)),
});

export const removePerson = (trip, personId) => ({
  ...trip,
  people: trip.people.filter((p) => p.id !== personId),
});

export const replaceTrip = (trips, trip) => trips.map((t) => (t.id === trip.id ? trip : t));

export const removeTrip = (trips, tripId) => trips.filter((t) => t.id !== tripId);

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export const peopleLabel = (trip) => plural(trip.people.length, 'person', 'people');

export const costsLabel = (trip) => (trip.costs.length ? plural(trip.costs.length, 'cost', 'costs') : 'no costs yet');

export const removeTripMessage = (trip) => {
  const what = trip.costs.length
    ? `Its ${peopleLabel(trip)} and ${plural(trip.costs.length, 'cost', 'costs')} are`
    : `Its ${peopleLabel(trip)} are`;
  return `${what} gone for good. You can't undo this.`;
};
