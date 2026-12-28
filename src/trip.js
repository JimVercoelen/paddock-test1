export const MIN_FRIENDS = 3;
export const MAX_FRIENDS = 8;

const NO_NAME = 'Type a name first.';
const FULL = `That is everyone: a trip has at most ${MAX_FRIENDS} friends.`;

const tidy = (name) => name.trim().replace(/\s+/g, ' ');
const sameName = (a, b) => a.normalize('NFC').toLowerCase() === b.normalize('NFC').toLowerCase();
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const nextId = (friends) => `f${Math.max(0, ...friends.map(({ id }) => Number(id.slice(1)) || 0)) + 1}`;

// Every change returns { trip } with the new trip, or { refusal } with the words to show.

export const startTrip = (name) => (tidy(name) ? { trip: { name: tidy(name), friends: [] } } : { refusal: NO_NAME });

export const renameTrip = (trip, name) => (tidy(name) ? { trip: { ...trip, name: tidy(name) } } : { refusal: NO_NAME });

export const addFriend = (trip, typed) => {
  const name = tidy(typed);
  if (trip.friends.length >= MAX_FRIENDS) return { refusal: FULL };
  if (!name) return { refusal: NO_NAME };
  const taken = trip.friends.find((friend) => sameName(friend.name, name));
  if (taken) return { refusal: `${taken.name} is already in this trip. Use another name, such as ${taken.name} K.` };
  return { trip: { ...trip, friends: [...trip.friends, { id: nextId(trip.friends), name }] } };
};

export const removeFriend = (trip, id) => ({
  trip: { ...trip, friends: trip.friends.filter((friend) => friend.id !== id) },
});

export const isFull = (trip) => trip.friends.length >= MAX_FRIENDS;

export const groupHint = (trip) => {
  const missing = MIN_FRIENDS - trip.friends.length;
  if (missing > 0) return `Add ${count(missing, 'more friend')}. A trip has ${MIN_FRIENDS} to ${MAX_FRIENDS}.`;
  return isFull(trip) ? FULL : null;
};

export const eraseWarning = ({ name, friends }) => {
  const what = friends.length ? `${name} and its ${count(friends.length, 'friend')}` : name;
  return `${what} will be gone for good. You can't get ${friends.length ? 'them' : 'it'} back.`;
};
