export const MIN_PEOPLE = 3;
export const MAX_PEOPLE = 8;

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const cleanName = (name) => name.normalize('NFC').trim().replace(/\s+/g, ' ');

const parseDay = (day) => new Date(`${day}T00:00:00Z`);

const isDay = (day) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = parseDay(day);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day);
};

const dayParts = (day) => {
  const date = parseDay(day);
  return {
    day: `${DAYS[date.getUTCDay()]} ${date.getUTCDate()}`,
    month: MONTHS[date.getUTCMonth()],
    year: String(date.getUTCFullYear()),
  };
};

export const formatDay = (day) => {
  const { day: weekday, month, year } = dayParts(day);
  return `${weekday} ${month} ${year}`;
};

export const formatDates = (start, end) => {
  if (start === end) return formatDay(end);
  const from = dayParts(start);
  const until = dayParts(end);
  if (from.year !== until.year) return `${formatDay(start)} – ${formatDay(end)}`;
  if (from.month !== until.month) return `${from.day} ${from.month} – ${formatDay(end)}`;
  return `${from.day} – ${formatDay(end)}`;
};

const checkPeople = (people) => {
  const taken = new Map();
  return people.map((person) => {
    const name = cleanName(person.name);
    if (!name) return 'Give this person a name.';
    const key = name.toLowerCase();
    if (taken.has(key)) return `There is already someone called ${taken.get(key)}.`;
    taken.set(key, name);
    return undefined;
  });
};

// Returns a message per field that breaks a rule, and {} when the trip can be saved.
export const checkTrip = ({ name, start, end, people }) => {
  const errors = {};
  if (!cleanName(name)) errors.name = 'Give the trip a name.';
  if (!isDay(start)) errors.start = 'Pick a start date.';
  if (!isDay(end)) errors.end = 'Pick an end date.';
  if (!errors.start && !errors.end && end < start) errors.end = "The trip can't end before it starts.";
  if (people.length < MIN_PEOPLE) errors.count = `Add at least ${MIN_PEOPLE} people.`;
  if (people.length > MAX_PEOPLE) errors.count = `A trip has at most ${MAX_PEOPLE} people.`;
  const messages = checkPeople(people);
  if (messages.some(Boolean)) errors.people = messages;
  return errors;
};

export const isValid = (errors) => Object.keys(errors).length === 0;

// Costs point at people by id, so a person keeps their id when their name changes.
export const buildTrip = (draft, kept) => {
  const used = [...(kept?.people ?? []), ...draft.people].map((person) => person.id ?? 0);
  let lastId = Math.max(0, ...used);
  return {
    name: cleanName(draft.name),
    start: draft.start,
    end: draft.end,
    people: draft.people.map((person) => ({ id: person.id ?? ++lastId, name: cleanName(person.name) })),
    costs: kept?.costs ?? [],
  };
};
