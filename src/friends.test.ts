import { describe, expect, it } from 'vitest';
import { MESSAGES, checkDraft, costsInvolving, sameNameKey, tripFromDraft, type TripDraft } from './friends';
import type { Trip } from './trip';

const trip: Trip = {
  name: 'Weekend in the hills',
  friends: [
    { id: 'f1', name: 'Sam' },
    { id: 'f2', name: 'Lou' },
    { id: 'f3', name: 'Ada' },
    { id: 'f4', name: 'Kit' },
  ],
  costs: [
    { id: 'c1', what: 'Groceries', amountCents: 1000, paidBy: 'f1', joinedBy: ['f1', 'f2'] },
    { id: 'c2', what: 'Fuel', amountCents: 4200, paidBy: 'f2', joinedBy: ['f1', 'f2', 'f3'] },
  ],
};

function draft(name: string, friends: string[]): TripDraft {
  return { name, friends: friends.map((n) => ({ name: n })) };
}

describe('checking a trip before it is saved', () => {
  it('accepts a name and 3 friends with different names', () => {
    const result = checkDraft(draft('Beach weekend', ['Sam', 'Lou', 'Ada']));
    expect(result.hasErrors).toBe(false);
    expect(result.name).toBeUndefined();
    expect(result.friends).toBeUndefined();
    expect(result.rows).toEqual([undefined, undefined, undefined]);
  });

  it('accepts 8 friends', () => {
    const names = ['Sam', 'Lou', 'Ada', 'Kit', 'Bo', 'Jo', 'Max', 'Ivy'];
    expect(checkDraft(draft('Beach weekend', names)).hasErrors).toBe(false);
  });

  it.each([[''], ['   ']])('refuses a trip without a name (%j)', (name) => {
    const result = checkDraft(draft(name, ['Sam', 'Lou', 'Ada']));
    expect(result.hasErrors).toBe(true);
    expect(result.name).toBe(MESSAGES.noName);
    expect(MESSAGES.noName).toBe('Give the trip a name');
  });

  it('refuses fewer than 3 friends, and blank rows do not count', () => {
    const result = checkDraft(draft('Beach weekend', ['Sam', 'Lou', '  ']));
    expect(result.hasErrors).toBe(true);
    expect(result.friends).toBe('A trip needs at least 3 friends');
  });

  it('refuses more than 8 friends', () => {
    const names = ['Sam', 'Lou', 'Ada', 'Kit', 'Bo', 'Jo', 'Max', 'Ivy', 'Tom'];
    expect(checkDraft(draft('Beach weekend', names)).friends).toBe('8 friends is the most for a trip');
  });

  it('marks both rows when two friends have the same name, ignoring capitals and spaces', () => {
    const result = checkDraft(draft('Beach weekend', ['Sam', 'Lou', ' sam ', 'Ada']));
    expect(result.hasErrors).toBe(true);
    expect(result.rows).toEqual(['Two friends have this name', undefined, 'Two friends have this name', undefined]);
  });

  it('refuses a blank name for a saved friend a cost involves, but lets a free friend go blank', () => {
    const blanked: TripDraft = {
      name: trip.name,
      friends: [{ id: 'f1', name: '  ' }, { id: 'f2', name: 'Lou' }, { id: 'f3', name: 'Ada' }, { id: 'f4', name: '' }],
    };
    const result = checkDraft(blanked, trip);
    expect(result.rows[0]).toBe('This friend is in a cost: give them a name');
    expect(result.rows[3]).toBeUndefined();
    expect(result.hasErrors).toBe(true);
  });

  it('treats "Mary  Ann" and "mary ann" as the same name', () => {
    expect(sameNameKey('Mary  Ann')).toBe(sameNameKey(' mary ann'));
  });
});

describe('how many costs a friend is in', () => {
  it('counts costs they paid or joined', () => {
    expect(costsInvolving(trip, 'f1')).toBe(2);
    expect(costsInvolving(trip, 'f2')).toBe(2);
    expect(costsInvolving(trip, 'f3')).toBe(1);
  });

  it('is zero for a friend in no cost, or with no trip', () => {
    expect(costsInvolving(trip, 'f4')).toBe(0);
    expect(costsInvolving(null, 'f1')).toBe(0);
  });
});

describe('the trip that gets saved', () => {
  it('a new trip gets a trimmed name, friends with fresh different ids, and no costs', () => {
    const saved = tripFromDraft(draft('  Beach weekend ', ['Sam', ' Lou  Lee ', '', 'Ada']), null);
    expect(saved.name).toBe('Beach weekend');
    expect(saved.friends.map((f) => f.name)).toEqual(['Sam', 'Lou Lee', 'Ada']);
    expect(new Set(saved.friends.map((f) => f.id)).size).toBe(3);
    expect(saved.costs).toEqual([]);
  });

  it('saved friends keep their id and costs stay as they were', () => {
    const changed: TripDraft = {
      name: 'Hills, round two',
      friends: [
        { id: 'f1', name: 'Sammy' },
        { id: 'f2', name: 'Lou' },
        { id: 'f3', name: 'Ada' },
        { name: 'Noor' },
      ],
    };
    const saved = tripFromDraft(changed, trip);
    expect(saved.name).toBe('Hills, round two');
    expect(saved.friends.slice(0, 3)).toEqual([
      { id: 'f1', name: 'Sammy' },
      { id: 'f2', name: 'Lou' },
      { id: 'f3', name: 'Ada' },
    ]);
    expect(saved.friends[3].name).toBe('Noor');
    expect(['f1', 'f2', 'f3', 'f4']).not.toContain(saved.friends[3].id);
    expect(saved.costs).toEqual(trip.costs);
  });

  it('a friend in no cost can be removed', () => {
    const withoutKit: TripDraft = { name: trip.name, friends: trip.friends.slice(0, 3) };
    expect(tripFromDraft(withoutKit, trip).friends.map((f) => f.id)).toEqual(['f1', 'f2', 'f3']);
  });

  it('refuses to drop a friend a cost involves', () => {
    const withoutAda: TripDraft = { name: trip.name, friends: [trip.friends[0], trip.friends[1], trip.friends[3]] };
    expect(() => tripFromDraft(withoutAda, trip)).toThrow("Ada is in a cost and can't be removed");
  });
});
