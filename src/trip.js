import { load, save } from './store.js';

export const minPeople = 3;
export const maxPeople = 8;
export const tooManyPeople = `A trip has at most ${maxPeople} people.`;

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// Days are 'YYYY-MM-DD' strings, read as UTC so no timezone can shift them; they sort as text.
const dateOf = (day) => new Date(`${day}T00:00:00Z`);
const isDay = (day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(dateOf(day).getTime());

export const formatDay = (day) => {
  const date = dateOf(day);
  return `${weekdays[date.getUTCDay()]} ${date.getUTCDate()} ${months[date.getUTCMonth()]}`;
};

export const formatDayWithYear = (day) => `${formatDay(day)} ${dateOf(day).getUTCFullYear()}`;

export const formatRange = (startsOn, endsOn) => {
  if (startsOn === endsOn) return formatDay(startsOn);
  if (startsOn.slice(0, 4) !== endsOn.slice(0, 4)) return `${formatDayWithYear(startsOn)} – ${formatDayWithYear(endsOn)}`;
  if (startsOn.slice(0, 7) !== endsOn.slice(0, 7)) return `${formatDay(startsOn)} – ${formatDay(endsOn)}`;
  const start = dateOf(startsOn);
  return `${weekdays[start.getUTCDay()]} ${start.getUTCDate()} – ${formatDay(endsOn)}`;
};

export const countDays = ({ startsOn, endsOn }) => (dateOf(endsOn) - dateOf(startsOn)) / 86_400_000 + 1;

// A slice, so a mistyped year never builds hundreds of thousands of days at once.
export const daysOf = (trip, from = 0, to = Infinity) => {
  const days = [];
  for (let i = from; i < Math.min(to, countDays(trip)); i += 1) {
    const date = dateOf(trip.startsOn);
    date.setUTCDate(date.getUTCDate() + i);
    days.push(date.toISOString().slice(0, 10));
  }
  return days;
};

const listOf = (parts) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`);

const checkDates = ({ startsOn, endsOn }, trip) => {
  const errors = {};
  if (!isDay(startsOn)) errors.startsOn = 'Pick the first day.';
  if (!isDay(endsOn)) errors.endsOn = 'Pick the last day.';
  if (errors.startsOn || errors.endsOn) return errors;
  if (endsOn < startsOn) return { endsOn: 'The last day is before the first day.' };

  const planned = [...new Set((trip?.dayItems ?? []).map((item) => item.day))].sort();
  const refusal = (days) =>
    `${listOf(days.map(formatDay))} still ${days.length === 1 ? 'has' : 'have'} something planned. Remove that first.`;
  const before = planned.filter((day) => day < startsOn);
  const after = planned.filter((day) => day > endsOn);
  if (before.length) errors.startsOn = refusal(before);
  if (after.length) errors.endsOn = refusal(after);
  return errors;
};

const checkPeople = ({ people }, trip) => {
  const person = {};
  const seen = new Set();
  const known = new Set((trip?.people ?? []).map(({ id }) => id));
  for (const { id, name } of people) {
    const trimmed = name.trim();
    const same = trimmed.toLowerCase();
    // An empty new line is ignored; emptying someone's name must not silently take them off.
    if (!trimmed && known.has(id)) person[id] = 'Fill in a name, or take this person off with ×.';
    if (trimmed && seen.has(same)) person[id] = `${trimmed} is already on the list.`;
    seen.add(same);
  }
  const count = people.filter(({ name }) => name.trim()).length;
  const errors = Object.keys(person).length ? { person } : {};
  if (count < minPeople) errors.people = `Add at least ${minPeople} people.`;
  if (count > maxPeople) errors.people = tooManyPeople;
  return errors;
};

// What is wrong with the form, per field; an empty object when it can be saved.
export const checkTrip = (draft, trip = null) => ({
  ...(draft.name.trim() ? {} : { name: 'Give the trip a name.' }),
  ...checkDates(draft, trip),
  ...checkPeople(draft, trip),
});

export const withDetails = (trip, { name, startsOn, endsOn, people }) => ({
  dayItems: [],
  costs: [],
  ...trip,
  name: name.trim(),
  startsOn,
  endsOn,
  people: people.filter((person) => person.name.trim()).map((person) => ({ id: person.id, name: person.name.trim() })),
});

export const itemsOn = (trip, day) => trip.dayItems.filter((item) => item.day === day);

export const addItem = (trip, day, text) =>
  text.trim() ? { ...trip, dayItems: [...trip.dayItems, { id: newId(), day, text: text.trim() }] } : trip;

export const changeItem = (trip, id, text) =>
  text.trim()
    ? { ...trip, dayItems: trip.dayItems.map((item) => (item.id === id ? { ...item, text: text.trim() } : item)) }
    : trip;

export const removeItem = (trip, id) => ({ ...trip, dayItems: trip.dayItems.filter((item) => item.id !== id) });

export const openTrip = () => load();

// Starts from what is stored now, so a change made in another tab is not overwritten.
// Returns the changed trip, or null when the browser refused to keep it.
export const keepChange = (change, fallback = null) => {
  const trip = change(load() ?? fallback);
  return save(trip) ? trip : null;
};
