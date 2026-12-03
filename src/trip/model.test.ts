import { describe, expect, it } from 'vitest';
import {
  MESSAGES,
  addFriend,
  canStart,
  emptyTrip,
  initial,
  removeFriend,
  renameFriend,
  startTrip,
  type Trip,
} from './model';

function withFriends(names: string[]): Trip {
  let trip = emptyTrip();
  names.forEach((name, i) => {
    const result = addFriend(trip, name, `f${i}`);
    if (!result.ok) throw new Error(result.error);
    trip = result.trip;
  });
  return trip;
}

function error(result: ReturnType<typeof addFriend>): string {
  if (result.ok) throw new Error('expected a refusal');
  return result.error;
}

describe('a new trip', () => {
  it('starts empty, in euro, not started', () => {
    expect(emptyTrip()).toEqual({ version: 1, name: '', currency: 'EUR', friends: [], costs: [], started: false });
  });
});

describe('adding friends (Done when 1)', () => {
  it('adds a friend with a tidied name and a colour of its own', () => {
    const trip = withFriends(['  Anna   de  Vries ', 'Bram']);
    expect(trip.friends.map((f) => f.name)).toEqual(['Anna de Vries', 'Bram']);
    expect(trip.friends[0].colour).not.toBe(trip.friends[1].colour);
  });

  it('refuses an empty name', () => {
    expect(error(addFriend(emptyTrip(), '   '))).toBe(MESSAGES.nameMissing);
  });

  it('refuses a name already on the trip, whatever the case', () => {
    expect(error(addFriend(withFriends(['Anna']), 'anna'))).toBe('There is already a friend called anna.');
  });

  it('allows 8 friends and refuses a 9th with the agreed message', () => {
    const eight = withFriends(['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8']);
    expect(eight.friends).toHaveLength(8);
    expect(new Set(eight.friends.map((f) => f.colour)).size).toBe(8);
    expect(error(addFriend(eight, 'Nine'))).toBe(
      'A trip has 3 to 8 friends. Remove someone before adding a new friend.',
    );
  });

  it('gives a freed colour to the next friend', () => {
    const trip = withFriends(['Anna', 'Bram', 'Cas']);
    const removed = removeFriend(trip, 'f1');
    if (!removed.ok) throw new Error(removed.error);
    const added = addFriend(removed.trip, 'Dewi');
    if (!added.ok) throw new Error(added.error);
    expect(added.trip.friends[added.trip.friends.length - 1].colour).toBe(trip.friends[1].colour);
  });
});

describe('renaming friends (Done when 1)', () => {
  it('renames a friend and keeps their colour', () => {
    const trip = withFriends(['Anna', 'Bram']);
    const result = renameFriend(trip, 'f0', 'Annie');
    if (!result.ok) throw new Error(result.error);
    expect(result.trip.friends[0]).toEqual({ ...trip.friends[0], name: 'Annie' });
  });

  it('lets a friend keep their own name in another case', () => {
    expect(renameFriend(withFriends(['Anna']), 'f0', 'ANNA').ok).toBe(true);
  });

  it("refuses another friend's name or an empty name", () => {
    const trip = withFriends(['Anna', 'Bram']);
    expect(error(renameFriend(trip, 'f1', 'Anna'))).toBe(MESSAGES.nameTaken('Anna'));
    expect(error(renameFriend(trip, 'f1', ''))).toBe(MESSAGES.nameMissing);
  });
});

describe('removing friends (Done when 1)', () => {
  it('removes a friend before the trip has started, even below 3', () => {
    const result = removeFriend(withFriends(['Anna', 'Bram']), 'f0');
    if (!result.ok) throw new Error(result.error);
    expect(result.trip.friends.map((f) => f.name)).toEqual(['Bram']);
  });

  it('refuses to go below 3 once the trip has started', () => {
    const started = startTrip(withFriends(['Anna', 'Bram', 'Cas']));
    expect(error(removeFriend(started, 'f0'))).toBe(
      'A trip has 3 to 8 friends. Add someone before removing a friend, or rename them instead.',
    );
    const four = addFriend(started, 'Dewi');
    if (!four.ok) throw new Error(four.error);
    expect(removeFriend(four.trip, 'f0').ok).toBe(true);
  });

  it('refuses a friend who paid or joined a cost, with the agreed message', () => {
    const trip: Trip = {
      ...withFriends(['Anna', 'Bram', 'Cas', 'Dewi']),
      costs: [{ id: 'c1', what: 'Dinner', amountCents: 6000, paidBy: 'f0', joined: ['f1', 'f2'] }],
    };
    expect(error(removeFriend(trip, 'f0'))).toBe(
      "Anna is in a cost, so they can't be removed. Take them out of that cost first.",
    );
    expect(error(removeFriend(trip, 'f2'))).toBe(MESSAGES.inCost('Cas'));
    expect(removeFriend(trip, 'f3').ok).toBe(true);
  });
});

describe('starting the trip (Done when 1)', () => {
  it('can start from 3 friends, and only once', () => {
    expect(canStart(withFriends(['Anna', 'Bram']))).toBe(false);
    const three = withFriends(['Anna', 'Bram', 'Cas']);
    expect(canStart(three)).toBe(true);
    const started = startTrip(three);
    expect(started.started).toBe(true);
    expect(canStart(started)).toBe(false);
  });

  it('does not start with too few friends', () => {
    const two = withFriends(['Anna', 'Bram']);
    expect(startTrip(two)).toBe(two);
  });
});

describe('badge initial', () => {
  it('shows the first letter in capitals, or ? for no name', () => {
    expect(initial(' anna')).toBe('A');
    expect(initial('éva')).toBe('É');
    expect(initial('')).toBe('?');
  });
});
