import { centsToInput, formatCents, parseAmount } from './money.js';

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

export const totalCents = (trip) => trip.costs.reduce((sum, c) => sum + c.amountCents, 0);

// "5 costs · €702.40", with " in total" after it under a trip's name.
export const costsLabel = (trip, { inTotal = false } = {}) => {
  if (!trip.costs.length) return 'no costs yet';
  return `${plural(trip.costs.length, 'cost', 'costs')} · ${formatCents(totalCents(trip))}${inTotal ? ' in total' : ''}`;
};

// ----- Costs -----

// A fresh Add a cost form: nobody picked as payer, everyone ticked as joining.
export const newCostForm = (trip) => ({ what: '', amount: '', paidBy: null, joinedBy: trip.people.map((p) => p.id) });

export const costForm = (cost) => ({
  what: cost.what,
  amount: centsToInput(cost.amountCents),
  paidBy: cost.paidBy,
  joinedBy: [...cost.joinedBy],
});

// Checks the Add or change a cost form.
// Returns { ok, errors: { what, amount, paidBy, joinedBy }, cents }.
export const validateCost = (trip, { what, amount, paidBy, joinedBy }) => {
  const ids = new Set(trip.people.map((p) => p.id));
  const parsed = parseAmount(amount);
  const errors = {
    what: what.trim() ? null : 'Say what it was.',
    amount: parsed.ok ? null : parsed.error,
    paidBy: ids.has(paidBy) ? null : 'Pick who paid.',
    joinedBy: joinedBy.some((id) => ids.has(id)) ? null : 'Tick at least one person.',
  };
  const ok = Object.values(errors).every((m) => !m);
  return { ok, errors, cents: parsed.ok ? parsed.cents : null };
};

// Joiners in the trip's own order, so a cost always reads the same way.
const cleanJoiners = (trip, joinedBy) => trip.people.map((p) => p.id).filter((id) => joinedBy.includes(id));

export const addCost = (trip, form, cents, newId = () => crypto.randomUUID(), now = () => new Date()) => ({
  ...trip,
  costs: [
    ...trip.costs,
    {
      id: newId(),
      what: form.what.trim(),
      amountCents: cents,
      paidBy: form.paidBy,
      joinedBy: cleanJoiners(trip, form.joinedBy),
      createdAt: now().toISOString(),
    },
  ],
});

export const changeCost = (trip, costId, form, cents) => ({
  ...trip,
  costs: trip.costs.map((c) =>
    c.id === costId
      ? { ...c, what: form.what.trim(), amountCents: cents, paidBy: form.paidBy, joinedBy: cleanJoiners(trip, form.joinedBy) }
      : c,
  ),
});

export const removeCost = (trip, costId) => ({ ...trip, costs: trip.costs.filter((c) => c.id !== costId) });

// Newest first: costs are kept in the order they were added.
export const costsNewestFirst = (trip) => [...trip.costs].reverse();

const nameOf = (trip, personId) => trip.people.find((p) => p.id === personId)?.name ?? 'Someone';

// "Daan paid · everyone" or "Chloé paid · Anna, Chloé, Daan"
export const costLine = (trip, cost) => {
  const everyone = trip.people.every((p) => cost.joinedBy.includes(p.id));
  const joined = everyone ? 'everyone' : cleanJoiners(trip, cost.joinedBy).map((id) => nameOf(trip, id)).join(', ');
  return `${nameOf(trip, cost.paidBy)} paid · ${joined}`;
};

export const splitHint = (trip, joinedBy) => {
  const n = cleanJoiners(trip, joinedBy).length;
  if (n === 0) return null;
  if (n === 1) return 'Only one person joined, so they carry it all.';
  return `Split equally among these ${n}.`;
};

export const removeTripMessage = (trip) => {
  const what = trip.costs.length
    ? `Its ${peopleLabel(trip)} and ${plural(trip.costs.length, 'cost', 'costs')} are`
    : `Its ${peopleLabel(trip)} are`;
  return `${what} gone for good. You can't undo this.`;
};
