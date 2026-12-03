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

  it('says so when the browser refuses to save', () => {
    const refusing = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    } as unknown as Storage;
    expect(saveTrip(sampleTrip(), refusing)).toBe(false);
  });
});
