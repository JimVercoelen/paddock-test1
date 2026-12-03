import { describe, expect, it } from 'vitest';
import { addFriend, emptyTrip } from './model';
import { STORAGE_KEY, loadTrip, saveTrip } from './storage';

function sampleTrip() {
  const result = addFriend({ ...emptyTrip(), name: 'Ardennes' }, 'Anna', 'f0');
  if (!result.ok) throw new Error(result.error);
  return result.trip;
}

describe('saving the trip in this browser (Done when 4)', () => {
  it('gives back the same trip after saving', () => {
    const trip = sampleTrip();
    expect(saveTrip(trip, localStorage)).toBe(true);
    expect(loadTrip(localStorage)).toEqual(trip);
  });

  it('has no trip on a first visit', () => {
    expect(loadTrip(localStorage)).toBeNull();
  });

  it('starts over when the save is damaged or of another shape', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadTrip(localStorage)).toBeNull();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...sampleTrip(), currency: 'USD' }));
    expect(loadTrip(localStorage)).toBeNull();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...sampleTrip(), friends: [{ id: 'x', name: 'X', colour: 99 }] }));
    expect(loadTrip(localStorage)).toBeNull();
  });

  it('starts over when the save has more than 8 friends or the same friend twice', () => {
    const friend = (i: number) => ({ id: `f${i}`, name: `F${i}`, colour: i % 8 });
    const nine = Array.from({ length: 9 }, (_, i) => friend(i));
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...sampleTrip(), friends: nine }));
    expect(loadTrip(localStorage)).toBeNull();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...sampleTrip(), friends: [friend(1), friend(1)] }));
    expect(loadTrip(localStorage)).toBeNull();
  });

  it('keeps the costs with the trip (TRIP-4, Done when 5)', () => {
    const trip = {
      ...sampleTrip(),
      costs: [{ id: 'c1', what: 'Dinner', amountCents: 6000, paidBy: 'f0', joined: ['f0'] }],
    };
    expect(saveTrip(trip, localStorage)).toBe(true);
    expect(loadTrip(localStorage)).toEqual(trip);
  });

  it('starts over when a saved cost is damaged', () => {
    const bad = { id: 'c1', what: 'Dinner', amountCents: 60.5, paidBy: 'f0', joined: ['f0'] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...sampleTrip(), costs: [bad] }));
    expect(loadTrip(localStorage)).toBeNull();
  });

  it('says so when the browser refuses to save', () => {
    const refusing = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    } as unknown as Storage;
    expect(saveTrip(sampleTrip(), refusing)).toBe(false);
  });
});
