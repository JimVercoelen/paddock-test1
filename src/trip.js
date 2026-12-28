import { readEuro } from './money.js';

export const MIN_FRIENDS = 3;
export const MAX_FRIENDS = 8;

const NO_NAME = 'Type a name first.';
const FULL = `That is everyone: a trip has at most ${MAX_FRIENDS} friends.`;

const tidy = (name) => name.trim().replace(/\s+/g, ' ');
const sameName = (a, b) => a.normalize('NFC').toLowerCase() === b.normalize('NFC').toLowerCase();
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words.join(''));

const nextId = (letter, items) => `${letter}${Math.max(0, ...items.map(({ id }) => Number(id.slice(1)) || 0)) + 1}`;

// Every change returns { trip } with the new trip, or { refusal } with the words to show.

export const startTrip = (name) => (tidy(name) ? { trip: { name: tidy(name), friends: [], costs: [] } } : { refusal: NO_NAME });

export const renameTrip = (trip, name) => (tidy(name) ? { trip: { ...trip, name: tidy(name) } } : { refusal: NO_NAME });

export const addFriend = (trip, typed) => {
  const name = tidy(typed);
  if (trip.friends.length >= MAX_FRIENDS) return { refusal: FULL };
  if (!name) return { refusal: NO_NAME };
  const taken = trip.friends.find((friend) => sameName(friend.name, name));
  if (taken) return { refusal: `${taken.name} is already in this trip. Use another name, such as ${taken.name} K.` };
  return { trip: { ...trip, friends: [...trip.friends, { id: nextId('f', trip.friends), name }] } };
};

export const removeFriend = (trip, id) => {
  const { name } = trip.friends.find((friend) => friend.id === id);
  const costs = trip.costs.filter(({ paidBy, joined }) => paidBy === id || joined.includes(id));
  if (costs.length) {
    const those = costs.length === 1 ? 'that' : 'those';
    return { refusal: `${name} is still in ${count(costs.length, 'cost')}: ${list(costs.map(({ what }) => what))}. Take ${name} out of ${those} first.` };
  }
  if (trip.costs.length && trip.friends.length <= MIN_FRIENDS) {
    return { refusal: `A trip with costs needs at least ${MIN_FRIENDS} friends. Add someone before removing ${name}.` };
  }
  return { trip: { ...trip, friends: trip.friends.filter((friend) => friend.id !== id) } };
};

export const canAddCost = (trip) => trip.friends.length >= MIN_FRIENDS;

// Saves what was filled in: a new cost, or the changed one when it has an `id`.
// Returns { trip }, or { refusals } with the words per field.
export const saveCost = (trip, { id, what, amount, paidBy, joined }) => {
  const cents = readEuro(amount);
  const isFriend = (friendId) => trip.friends.some((friend) => friend.id === friendId);
  const cost = {
    id: id ?? nextId('c', trip.costs),
    what: tidy(what),
    cents,
    paidBy,
    joined: trip.friends.map((friend) => friend.id).filter((friendId) => joined.includes(friendId)),
  };
  const refusals = {
    ...(!cost.what && { what: 'Say what it was.' }),
    ...(!cents && { amount: 'Fill in an amount above €0.00 with at most two decimals, such as 12,50.' }),
    ...(!isFriend(paidBy) && { paidBy: 'Pick who paid.' }),
    ...(!cost.joined.length && { joined: 'Pick at least one friend who joined.' }),
  };
  if (Object.keys(refusals).length) return { refusals };
  const costs = id ? trip.costs.map((old) => (old.id === id ? cost : old)) : [...trip.costs, cost];
  return { trip: { ...trip, costs } };
};

export const removeCost = (trip, id) => ({ trip: { ...trip, costs: trip.costs.filter((cost) => cost.id !== id) } });

export const whoWasIn = ({ friends }, { paidBy, joined }) => {
  const names = friends.filter(({ id }) => joined.includes(id)).map(({ name }) => name);
  const payer = friends.find(({ id }) => id === paidBy).name;
  return `${payer} paid · ${names.length === friends.length ? 'everyone' : list(names)} joined`;
};

export const isFull = (trip) => trip.friends.length >= MAX_FRIENDS;

export const groupHint = (trip) => {
  const missing = MIN_FRIENDS - trip.friends.length;
  if (missing > 0) return `Add ${count(missing, 'more friend')}. A trip has ${MIN_FRIENDS} to ${MAX_FRIENDS}.`;
  return isFull(trip) ? FULL : null;
};

export const eraseWarning = ({ name, friends, costs }) => {
  const parts = [[friends, 'friend'], [costs, 'cost']].filter(([items]) => items.length);
  const what = list([name, ...parts.map(([items, word]) => `its ${count(items.length, word)}`)]);
  return `${what} will be gone for good. You can't get ${parts.length ? 'them' : 'it'} back.`;
};
