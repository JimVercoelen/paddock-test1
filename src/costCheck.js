import { parseAmount } from './money.js';

// Checks the cost form. Returns the cleaned cost and the message per field.
export const checkCost = (trip, { what, amount, paidBy, joinedBy }) => {
  const ids = new Set(trip.people.map((p) => p.id));
  const cleanWhat = String(what ?? '').trim();
  const parsed = parseAmount(amount);
  const joined = trip.people.map((p) => p.id).filter((id) => joinedBy.includes(id));
  const errors = {
    what: cleanWhat ? '' : 'Say what it was.',
    amount: parsed.error ?? '',
    paidBy: ids.has(paidBy) ? '' : 'Pick who paid.',
    joinedBy: joined.length ? '' : 'Tick at least one person who joined.',
  };
  const ok = Object.values(errors).every((e) => !e);
  return {
    ok,
    errors,
    cost: ok ? { what: cleanWhat, amountCents: parsed.cents, paidBy, joinedBy: joined } : null,
  };
};

// The costs someone paid for or joined: they block removing that person.
export const costsOf = (trip, personId) =>
  trip.costs.filter((c) => c.paidBy === personId || c.joinedBy.includes(personId));

// "Cabin", "Cabin and Groceries", "Cabin, Groceries and Kayak rental".
export const andList = (items) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

const nameOf = (trip, id) => trip.people.find((p) => p.id === id)?.name ?? '';

// "Ben paid · everyone joined" or "Cas paid · Anna, Cas and Dina joined".
export const costLine = (trip, cost) => {
  const everyone = trip.people.every((p) => cost.joinedBy.includes(p.id));
  const joined = everyone ? 'everyone' : andList(cost.joinedBy.map((id) => nameOf(trip, id)));
  return `${nameOf(trip, cost.paidBy)} paid · ${joined} joined`;
};

// Checks a person's name against the others on the trip.
export const checkPersonName = (trip, name, personId = null) => {
  const clean = String(name ?? '').trim();
  if (!clean) return { ok: false, name: clean, error: 'Fill in a name.' };
  const key = clean.toLocaleLowerCase();
  const taken = trip.people.some((p) => p.id !== personId && p.name.toLocaleLowerCase() === key);
  if (taken) {
    return { ok: false, name: clean, error: `There is already a${/^[aeiou]/i.test(clean) ? 'n' : ''} ${clean}. Make the names different.` };
  }
  return { ok: true, name: clean, error: '' };
};
