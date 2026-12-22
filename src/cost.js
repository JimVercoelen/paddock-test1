import { formatEuros, isAmount, parseAmount } from './money.js';
import { splitEqually } from './split.js';
import { cleanText } from './text.js';

// Returns a message per field that breaks a rule, and {} when the cost can be saved.
export const checkCost = ({ what, amount, paidBy, joined }) => {
  const errors = {};
  if (!cleanText(what)) errors.what = 'Say what it was.';
  const { error } = parseAmount(amount);
  if (error) errors.amount = error;
  if (!paidBy) errors.paidBy = 'Pick who paid.';
  if (joined.length === 0) errors.joined = 'Pick at least one person who joined.';
  return errors;
};

const isIn = (cost, personId) => cost.paidBy === personId || cost.joined.includes(personId);

export const countCosts = (costs, personId) => costs.filter((cost) => isIn(cost, personId)).length;

// Whether a kept list of costs can be used with these people.
export const areCosts = (costs, personIds) =>
  Array.isArray(costs) &&
  new Set(costs.map((cost) => cost.id)).size === costs.length &&
  costs.every(
    ({ id, what, cents, paidBy, joined }) =>
      Number.isSafeInteger(id) &&
      id > 0 &&
      cleanText(what) !== '' &&
      isAmount(cents) &&
      personIds.includes(paidBy) &&
      joined.length > 0 &&
      new Set(joined).size === joined.length &&
      joined.every((personId) => personIds.includes(personId)),
  );

// Adds the cost, or replaces the one with the draft's id.
export const putCost = (trip, draft) => {
  const cost = {
    id: draft.id ?? Math.max(0, ...trip.costs.map(({ id }) => id)) + 1,
    what: cleanText(draft.what),
    cents: parseAmount(draft.amount).cents,
    paidBy: draft.paidBy,
    joined: trip.people.map((person) => person.id).filter((id) => draft.joined.includes(id)),
  };
  const costs = draft.id ? trip.costs.map((kept) => (kept.id === cost.id ? cost : kept)) : [...trip.costs, cost];
  return { ...trip, costs };
};

export const removeCost = (trip, id) => ({ ...trip, costs: trip.costs.filter((cost) => cost.id !== id) });

// Another tab can change the trip while a form is open. These say why the form can't be saved any more.
export const costConflict = (trip, draft) => {
  if (draft.id && !trip.costs.some((cost) => cost.id === draft.id)) {
    return 'This cost was removed in another tab. Cancel to go back to the trip.';
  }
  const personIds = trip.people.map((person) => person.id);
  if (![draft.paidBy, ...draft.joined].every((id) => personIds.includes(id))) {
    return 'Someone in this cost was removed from the trip in another tab. Cancel and open the cost again.';
  }
  return undefined;
};

export const peopleConflict = (trip, people) => {
  const staying = people.map((person) => person.id);
  const lost = trip.people.find(({ id }) => !staying.includes(id) && countCosts(trip.costs, id) > 0);
  return lost && `${lost.name} was put in a cost in another tab and can't be removed. Cancel and open this form again.`;
};

export const describeCost = (cost, people) => {
  const payer = people.find((person) => person.id === cost.paidBy).name;
  const joined = people.filter((person) => cost.joined.includes(person.id)).map((person) => person.name);
  return { payer, joined: joined.length === people.length ? 'everyone' : joined.join(', ') };
};

export const describeShare = (cents, count) => {
  if (count === 1) return `${formatEuros(cents)} for 1 person.`;
  const shares = splitEqually(cents, count);
  const [most, least] = [shares[0], shares.at(-1)].map(formatEuros);
  return `${most === least ? most : `${least} or ${most}`} each for ${count} people.`;
};
