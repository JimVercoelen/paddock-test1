export const minPeople = 3;
export const maxPeople = 8;

// Checks the New trip form. Returns the cleaned values and the messages per field.
export const checkNewTrip = (tripName, fields) => {
  const name = tripName.trim();
  const names = fields.map((f) => f.trim());
  const errors = { name: '', people: names.map(() => '') };
  if (!name) errors.name = 'Give the trip a name.';

  const seen = new Set();
  names.forEach((n, i) => {
    if (!n) return;
    const key = n.toLocaleLowerCase();
    if (seen.has(key)) errors.people[i] = `There is already a${/^[aeiou]/i.test(n) ? 'n' : ''} ${n}. Make the names different.`;
    seen.add(key);
  });

  const filled = names.filter(Boolean);
  if (filled.length < minPeople) {
    const empty = names.findIndex((n) => !n);
    const at = empty === -1 ? names.length - 1 : empty;
    if (!errors.people[at]) errors.people[at] = 'A trip needs at least 3 people.';
  }

  const ok = !errors.name && errors.people.every((e) => !e);
  return { ok, name, names: filled, errors };
};
