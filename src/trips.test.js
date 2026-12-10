import { describe, expect, test } from 'vitest';
import {
  addPerson,
  checkPersonName,
  costsLabel,
  createTrip,
  peopleLabel,
  removeBlocker,
  removePerson,
  removeTrip,
  removeTripMessage,
  renamePerson,
  replaceTrip,
  validateNewTrip,
} from './trips.js';

const counter = () => {
  let n = 0;
  return () => `id-${++n}`;
};

const trip = (names = ['Anna', 'Ben', 'Cleo'], costs = []) => ({
  ...createTrip({ name: 'Ardennes', names }, counter()),
  costs,
});

const eight = ['Anna', 'Ben', 'Cleo', 'Daan', 'Eva', 'Finn', 'Gus', 'Hana'];

describe('starting a trip', () => {
  test('a name and 3 people is accepted', () => {
    expect(validateNewTrip({ name: 'Ardennes', names: ['Anna', 'Ben', 'Cleo'] }).ok).toBe(true);
  });

  test('8 people is accepted, 9 is refused', () => {
    expect(validateNewTrip({ name: 'Ardennes', names: eight }).ok).toBe(true);
    const result = validateNewTrip({ name: 'Ardennes', names: [...eight, 'Iris'] });
    expect(result.ok).toBe(false);
    expect(result.errors.group).toBe('A trip has at most 8 people.');
  });

  test('no trip name is refused', () => {
    const result = validateNewTrip({ name: '  ', names: ['Anna', 'Ben', 'Cleo'] });
    expect(result.ok).toBe(false);
    expect(result.errors.name).toBe('Give the trip a name.');
  });

  test('fewer than 3 people is said under the first empty name', () => {
    const result = validateNewTrip({ name: 'Ardennes', names: ['Anna', '', ' '] });
    expect(result.ok).toBe(false);
    expect(result.errors.people).toEqual([null, 'Add at least 3 people.', null]);
  });

  test('the same name twice is said under the second one, ignoring case and spaces', () => {
    const result = validateNewTrip({ name: 'Ardennes', names: ['Anna', 'Ben', ' anna '] });
    expect(result.ok).toBe(false);
    expect(result.errors.people).toEqual([null, null, 'anna is in twice. Give everyone their own name.']);
  });

  test('the new trip is trimmed, skips empty names and has no costs', () => {
    const made = createTrip({ name: ' Ardennes ', names: [' Anna', '', 'Ben', 'Cleo '] }, counter());
    expect(made.name).toBe('Ardennes');
    expect(made.people.map((p) => p.name)).toEqual(['Anna', 'Ben', 'Cleo']);
    expect(new Set([made.id, ...made.people.map((p) => p.id)]).size).toBe(4);
    expect(made.costs).toEqual([]);
  });
});

describe('people on a trip', () => {
  test('adds and renames someone', () => {
    const added = addPerson(trip(), ' Daan ', () => 'new');
    expect(added.people.map((p) => p.name)).toEqual(['Anna', 'Ben', 'Cleo', 'Daan']);
    const renamed = renamePerson(added, 'new', 'Dana');
    expect(renamed.people.map((p) => p.name)).toEqual(['Anna', 'Ben', 'Cleo', 'Dana']);
  });

  test('refuses an empty name and a name already in the trip', () => {
    const t = trip();
    expect(checkPersonName(t, ' ')).toBe('Give them a name.');
    expect(checkPersonName(t, 'anna')).toBe('anna is already in this trip. Give everyone their own name.');
    expect(checkPersonName(t, 'Ben', t.people[0].id)).toBe('Ben is already in this trip. Give everyone their own name.');
  });

  test('keeping your own name when renaming is fine', () => {
    const t = trip();
    expect(checkPersonName(t, 'ANNA', t.people[0].id)).toBe(null);
  });

  test('a ninth person is refused, renaming at 8 is fine', () => {
    const t = trip(eight);
    expect(checkPersonName(t, 'Iris')).toBe('A trip has at most 8 people.');
    expect(checkPersonName(t, 'Iris', t.people[0].id)).toBe(null);
  });

  test('someone can be removed from 4, not from 3', () => {
    const four = trip(['Anna', 'Ben', 'Cleo', 'Daan']);
    expect(removeBlocker(four, four.people[3].id)).toBe(null);
    expect(removePerson(four, four.people[3].id).people).toHaveLength(3);
    const three = trip();
    expect(removeBlocker(three, three.people[0].id)).toBe('A trip needs at least 3 people.');
  });

  test('someone who paid or joined a cost cannot be removed', () => {
    const t = trip(['Anna', 'Ben', 'Cleo', 'Daan']);
    const [anna, ben, cleo] = t.people;
    const withCost = { ...t, costs: [{ paidBy: anna.id, joinedBy: [ben.id] }] };
    expect(removeBlocker(withCost, anna.id)).toBe("Anna is in a cost, so they can't be removed.");
    expect(removeBlocker(withCost, ben.id)).toBe("Ben is in a cost, so they can't be removed.");
    expect(removeBlocker(withCost, cleo.id)).toBe(null);
  });
});

describe('the list of trips', () => {
  test('replaces and removes only the trip meant', () => {
    const a = { id: 'a', name: 'A' };
    const b = { id: 'b', name: 'B' };
    expect(replaceTrip([a, b], { id: 'b', name: 'C' })).toEqual([a, { id: 'b', name: 'C' }]);
    expect(removeTrip([a, b], 'a')).toEqual([b]);
  });

  test('says how many people and costs a trip has', () => {
    expect(peopleLabel(trip())).toBe('3 people');
    expect(costsLabel(trip())).toBe('no costs yet');
    expect(costsLabel(trip(undefined, [{ amountCents: 1250 }]))).toBe('1 cost · €12.50');
    expect(costsLabel(trip(undefined, [{ amountCents: 1250 }, { amountCents: 750 }]))).toBe('2 costs · €20.00');
  });

  test('removing a trip says what goes with it', () => {
    expect(removeTripMessage(trip())).toBe("Its 3 people are gone for good. You can't undo this.");
    expect(removeTripMessage(trip(undefined, [{}, {}]))).toBe(
      "Its 3 people and 2 costs are gone for good. You can't undo this.",
    );
  });
});
