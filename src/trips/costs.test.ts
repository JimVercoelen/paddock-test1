import { describe, expect, it } from 'vitest';
import {
  addCost,
  amountInputText,
  costErrors,
  costsNewestFirst,
  deleteCost,
  inPeopleOrder,
  joinedLabel,
  MAX_AMOUNT_CENTS,
  parseAmount,
  splitCost,
  today,
  updateCost,
  type CostInput,
  type CostResult,
} from './costs';
import { addPerson, createTrip, tripTotalCents } from './trips';
import type { Cost, Trip } from './types';

function ok(result: CostResult): Trip {
  if (!result.ok) throw new Error(result.error);
  return result.trip;
}

/** Ardennes weekend with Sanne (p0), Daan (p1) and Noor (p2). */
function tripWithPeople(): Trip {
  let trip = createTrip('Ardennes weekend', new Date('2026-06-01T10:00:00Z'), 'trip-1');
  ['Sanne', 'Daan', 'Noor'].forEach((name, i) => {
    const result = addPerson(trip, name, `p${i}`);
    if (!result.ok) throw new Error(result.error);
    trip = result.trip;
  });
  return trip;
}

function input(extra: Partial<CostInput> = {}): CostInput {
  return {
    what: 'Groceries',
    amount: '12,50',
    paidBy: 'p0',
    joinedBy: ['p0', 'p1', 'p2'],
    date: '2026-06-12',
    ...extra,
  };
}

function cost(id: string, date: string): Cost {
  return { id, what: id, amountCents: 100, paidBy: 'p0', joinedBy: ['p0'], date };
}

describe('reading an amount', () => {
  // Requirement 2
  it.each([
    ['12,50', 1250],
    ['12.50', 1250],
    ['12,5', 1250],
    ['12.', 1200],
    ['12', 1200],
    ['€ 12.50', 1250],
    [' 12 , 50 ', 1250],
    [',50', 50],
    ['.5', 50],
    ['0.01', 1],
    ['0', 0],
  ])('reads %j as %i cents', (text, cents) => {
    expect(parseAmount(text)).toBe(cents);
  });

  it.each(['', 'abc', '12.505', '1.234,50', '1,234.50', '-5', '12€', '€', '.'])(
    'refuses %j',
    (text) => {
      expect(parseAmount(text)).toBeNull();
    },
  );

  it('shows cents back in the field as 96.00 when editing', () => {
    expect(amountInputText(9600)).toBe('96.00');
    expect(amountInputText(1205)).toBe('12.05');
    expect(amountInputText(7)).toBe('0.07');
    expect(parseAmount(amountInputText(123456))).toBe(123456);
  });
});

describe('the equal split', () => {
  // Requirement 4
  it('splits €10.00 over 3 as 3.34, 3.33, 3.33', () => {
    expect([...splitCost(1000, ['a', 'b', 'c']).values()]).toEqual([334, 333, 333]);
  });

  // Requirement 4
  it('gives one person the whole amount, and nobody nothing', () => {
    expect(splitCost(1250, ['a'])).toEqual(new Map([['a', 1250]]));
    expect(splitCost(1250, []).size).toBe(0);
  });

  it('always adds up to the amount', () => {
    for (const amount of [1, 2, 99, 100, 1001, 12345, 99999]) {
      for (let n = 1; n <= 8; n++) {
        const ids = Array.from({ length: n }, (_, i) => `p${i}`);
        const shares = [...splitCost(amount, ids).values()];
        expect(shares.reduce((a, b) => a + b, 0)).toBe(amount);
        expect(Math.max(...shares) - Math.min(...shares)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('gives the leftover cents in the trip’s people order, not the tick order', () => {
    const trip = tripWithPeople();
    expect(inPeopleOrder(trip.people, ['p2', 'p0'])).toEqual(['p0', 'p2']);
    expect(inPeopleOrder(trip.people, ['p2', 'gone'])).toEqual(['p2']);
  });
});

describe('checking a cost', () => {
  it('accepts a full cost', () => {
    expect(costErrors(tripWithPeople(), input())).toEqual({});
  });

  // Requirement 1
  it.each(['', '  ', '0', '0,00', '-5', '-0.50'])(
    'refuses an amount of %j as not above zero',
    (amount) => {
      expect(costErrors(tripWithPeople(), input({ amount })).amount).toBe(
        'Enter an amount above €0.00',
      );
    },
  );

  it('refuses an amount it can’t read, and one over a million', () => {
    expect(costErrors(tripWithPeople(), input({ amount: '12.505' })).amount).toBe(
      'Enter an amount like 12.50',
    );
    expect(
      costErrors(tripWithPeople(), input({ amount: amountInputText(MAX_AMOUNT_CENTS) })).amount,
    ).toBeUndefined();
    expect(costErrors(tripWithPeople(), input({ amount: '1000000.01' })).amount).toBe(
      'Enter an amount up to €1000000.00',
    );
  });

  // Requirement 1
  it('needs a payer who is on the trip', () => {
    expect(costErrors(tripWithPeople(), input({ paidBy: null })).paidBy).toBe('Pick who paid');
    expect(costErrors(tripWithPeople(), input({ paidBy: 'gone' })).paidBy).toBe('Pick who paid');
  });

  // Requirement 1
  it('needs at least one person on the trip who joined', () => {
    expect(costErrors(tripWithPeople(), input({ joinedBy: [] })).joinedBy).toBe(
      'Tick at least one person who joined',
    );
    expect(costErrors(tripWithPeople(), input({ joinedBy: ['gone'] })).joinedBy).toBeDefined();
  });

  it('needs what it was for, up to 100 characters, and a real date', () => {
    const trip = tripWithPeople();
    expect(costErrors(trip, input({ what: '  ' })).what).toBe('Say what it was for.');
    expect(costErrors(trip, input({ what: 'x'.repeat(100) })).what).toBeUndefined();
    expect(costErrors(trip, input({ what: 'x'.repeat(101) })).what).toMatch(/100 characters/);
    expect(costErrors(trip, input({ date: '' })).date).toBe('Pick a date');
    expect(costErrors(trip, input({ date: '2026-02-30' })).date).toBe('Pick a date');
  });

  // Requirement 1
  it('says how many things to fix and saves nothing', () => {
    const trip = tripWithPeople();
    const result = addCost(trip, input({ amount: '0', paidBy: null, joinedBy: [] }));
    expect(result).toMatchObject({ ok: false, error: 'Fix 3 things to save this cost.' });
    expect(addCost(trip, input({ amount: '' }))).toMatchObject({
      ok: false,
      error: 'Fix 1 thing to save this cost.',
    });
  });
});

describe('adding, editing and deleting', () => {
  it('adds a cost in cents with a clean name and the people in trip order', () => {
    const trip = ok(
      addCost(
        tripWithPeople(),
        input({ what: '  Cabin   deposit ', amount: '96', joinedBy: ['p2', 'p0'] }),
        'c1',
      ),
    );
    expect(trip.costs).toEqual([
      {
        id: 'c1',
        what: 'Cabin deposit',
        amountCents: 9600,
        paidBy: 'p0',
        joinedBy: ['p0', 'p2'],
        date: '2026-06-12',
      },
    ]);
    expect(tripTotalCents(trip)).toBe(9600);
  });

  // Requirement 3
  it('edits one cost and leaves the others as they were', () => {
    let trip = ok(addCost(tripWithPeople(), input(), 'c1'));
    trip = ok(addCost(trip, input({ what: 'Fuel', amount: '40' }), 'c2'));
    const edited = ok(
      updateCost(
        trip,
        'c1',
        input({ what: 'Groceries Sat', amount: '20.10', paidBy: 'p1', joinedBy: ['p1'] }),
      ),
    );
    expect(edited.costs).toEqual([
      {
        id: 'c1',
        what: 'Groceries Sat',
        amountCents: 2010,
        paidBy: 'p1',
        joinedBy: ['p1'],
        date: '2026-06-12',
      },
      trip.costs[1],
    ]);
  });

  it('refuses to edit a cost that is gone, or an edit that makes it invalid', () => {
    const trip = ok(addCost(tripWithPeople(), input(), 'c1'));
    expect(updateCost(trip, 'nope', input())).toEqual({
      ok: false,
      error: 'This cost is no longer on the trip.',
    });
    expect(updateCost(trip, 'c1', input({ amount: '0' })).ok).toBe(false);
  });

  // Requirement 3
  it('deletes only the chosen cost', () => {
    let trip = ok(addCost(tripWithPeople(), input(), 'c1'));
    trip = ok(addCost(trip, input(), 'c2'));
    expect(deleteCost(trip, 'c1').costs.map((c) => c.id)).toEqual(['c2']);
    expect(deleteCost(trip, 'missing').costs).toHaveLength(2);
  });
});

describe('the cost list', () => {
  it('lists the newest date first, and on the same date the one added last first', () => {
    const list = costsNewestFirst([
      cost('a', '2026-06-12'),
      cost('b', '2026-06-13'),
      cost('c', '2026-06-12'),
      cost('d', '2027-01-01'),
    ]);
    expect(list.map((c) => c.id)).toEqual(['d', 'b', 'c', 'a']);
  });

  it('says "Everyone" when the whole group joined, otherwise the names in trip order', () => {
    const trip = tripWithPeople();
    expect(joinedLabel(trip, { ...cost('a', '2026-06-12'), joinedBy: ['p0', 'p1', 'p2'] })).toBe(
      'Everyone',
    );
    expect(joinedLabel(trip, { ...cost('a', '2026-06-12'), joinedBy: ['p2', 'p0'] })).toBe(
      'Sanne, Noor',
    );
  });

  it('gives today as a plain day in the phone’s own time', () => {
    expect(today(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});
