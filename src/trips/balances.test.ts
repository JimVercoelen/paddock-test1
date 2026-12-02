import { describe, expect, it } from 'vitest';
import {
  balances,
  isSquare,
  markAsPaid,
  paybacksNewestFirst,
  settleUp,
  undoPayback,
  type Payment,
} from './balances';
import { addPerson, createTrip, personUsage, removePerson } from './trips';
import type { Cost, Payback, Trip } from './types';

/** A trip with these people as p0, p1, … in this order. */
function tripWith(names: string[], costs: Cost[] = [], paybacks: Payback[] = []): Trip {
  let trip = createTrip('Ardennes weekend', new Date('2026-06-01T10:00:00Z'), 'trip-1');
  names.forEach((name, i) => {
    const result = addPerson(trip, name, `p${i}`);
    if (!result.ok) throw new Error(result.error);
    trip = result.trip;
  });
  return { ...trip, costs, paybacks };
}

function cost(id: string, amountCents: number, paidBy: string, joinedBy: string[]): Cost {
  return { id, what: id, amountCents, paidBy, joinedBy, date: '2026-06-12' };
}

const sum = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0);

/** Applies the payments to the balances: what is left for each person afterwards. */
function afterPaying(all: Map<string, number>, payments: Payment[]): Map<string, number> {
  const left = new Map(all);
  for (const p of payments) {
    left.set(p.from, left.get(p.from)! + p.amountCents);
    left.set(p.to, left.get(p.to)! - p.amountCents);
  }
  return left;
}

/** Marks every payment in the list as paid, one by one, as the screen does. */
function markAll(trip: Trip): Trip {
  let next = trip;
  settleUp(trip).forEach((payment, i) => {
    next = markAsPaid(next, payment, '2026-06-15', `pb${i}`);
  });
  return next;
}

/** A small seeded random generator, so the "any trip" checks run the same every time. */
function random(seed: number) {
  let s = seed;
  return (n: number) => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s % n;
  };
}

/** Random trips of 1 to 8 people with up to 10 costs each. */
function randomTrips(count: number): Trip[] {
  const pick = random(42);
  return Array.from({ length: count }, () => {
    const n = 1 + pick(8);
    const ids = Array.from({ length: n }, (_, i) => `p${i}`);
    const costs = Array.from({ length: pick(11) }, (_, c) => {
      const joined = ids.filter(() => pick(3) > 0);
      return cost(`c${c}`, 1 + pick(50000), ids[pick(n)]!, joined.length ? joined : [ids[0]!]);
    });
    return tripWith(
      ids.map((id) => `Person ${id}`),
      costs,
    );
  });
}

describe('balances', () => {
  // Requirement 1
  it('splits €10 over 3 people as 3.34 / 3.33 / 3.33 in the balances', () => {
    const trip = tripWith(['Sanne', 'Daan', 'Noor'], [cost('c1', 1000, 'p0', ['p0', 'p1', 'p2'])]);
    // Sanne paid 10.00 and her share is 3.34: she gets back 6.66.
    expect(balances(trip)).toEqual(
      new Map([
        ['p0', 666],
        ['p1', -333],
        ['p2', -333],
      ]),
    );
  });

  it('is paid minus shares, plus paybacks made, minus paybacks received', () => {
    const trip = tripWith(
      ['Sanne', 'Daan', 'Noor'],
      [cost('c1', 9000, 'p0', ['p0', 'p1', 'p2']), cost('c2', 3000, 'p1', ['p1', 'p2'])],
      [{ id: 'pb1', from: 'p2', to: 'p0', amountCents: 2000, date: '2026-06-14' }],
    );
    // Sanne: +90 −30 −20 received = 40. Daan: +30 −30 −15 = −15. Noor: −30 −15 +20 made = −25.
    expect(balances(trip)).toEqual(
      new Map([
        ['p0', 4000],
        ['p1', -1500],
        ['p2', -2500],
      ]),
    );
  });

  it('gives a cost one person paid alone for themselves a balance of zero', () => {
    const trip = tripWith(['Sanne', 'Daan', 'Noor'], [cost('c1', 4200, 'p1', ['p1'])]);
    expect([...balances(trip).values()]).toEqual([0, 0, 0]);
    expect(isSquare(balances(trip))).toBe(true);
    expect(settleUp(trip)).toEqual([]);
  });

  it('has everyone at zero on a trip without costs, and nobody on an empty trip', () => {
    expect([...balances(tripWith(['Sanne', 'Daan'])).values()]).toEqual([0, 0]);
    expect(balances(tripWith([])).size).toBe(0);
    expect(settleUp(tripWith([]))).toEqual([]);
  });

  // Requirement 2
  it('always adds up to zero, before and after paybacks', () => {
    for (const trip of randomTrips(300)) {
      expect(sum(balances(trip))).toBe(0);
      const paid = markAll(trip);
      expect(sum(balances(paid))).toBe(0);
    }
  });

  // Requirement 4
  it('lets a late joiner owe nothing for costs they were not on', () => {
    const before = tripWith(
      ['Sanne', 'Daan', 'Noor'],
      [cost('c1', 9000, 'p0', ['p0', 'p1', 'p2'])],
    );
    let trip = before;
    const joined = addPerson(trip, 'Lars', 'p3');
    if (!joined.ok) throw new Error(joined.error);
    trip = joined.trip;

    expect(balances(trip).get('p3')).toBe(0);
    expect(settleUp(trip).some((p) => p.from === 'p3' || p.to === 'p3')).toBe(false);
    // The others' balances don't change because someone joined.
    for (const id of ['p0', 'p1', 'p2'])
      expect(balances(trip).get(id)).toBe(balances(before).get(id));

    // Lars only shares the cost he's ticked on.
    trip = { ...trip, costs: [...trip.costs, cost('c2', 4000, 'p3', ['p0', 'p3'])] };
    expect(balances(trip).get('p3')).toBe(2000);
    expect(balances(trip).get('p1')).toBe(-3000);
  });
});

describe('who pays whom', () => {
  it('has the biggest debtor pay the biggest creditor first', () => {
    const trip = tripWith(
      ['Sanne', 'Daan', 'Noor', 'Lars'],
      [cost('c1', 8000, 'p0', ['p0', 'p1', 'p2', 'p3']), cost('c2', 2000, 'p1', ['p1', 'p3'])],
    );
    // Sanne +60, Daan −20 +20 −10 = −10, Noor −20, Lars −20 −10 = −30.
    expect(settleUp(trip)).toEqual([
      { from: 'p3', to: 'p0', amountCents: 3000 },
      { from: 'p2', to: 'p0', amountCents: 2000 },
      { from: 'p1', to: 'p0', amountCents: 1000 },
    ]);
  });

  it('breaks ties by who comes first on the trip, so the list never jumps around', () => {
    const trip = tripWith(['Sanne', 'Daan', 'Noor'], [cost('c1', 1200, 'p2', ['p0', 'p1', 'p2'])]);
    expect(settleUp(trip)).toEqual([
      { from: 'p0', to: 'p2', amountCents: 400 },
      { from: 'p1', to: 'p2', amountCents: 400 },
    ]);
    expect(settleUp(trip)).toEqual(settleUp(trip));
  });

  // Requirement 3
  it('has at most one payment fewer than the number of people and leaves everyone at zero', () => {
    for (const trip of randomTrips(300)) {
      const all = balances(trip);
      const payments = settleUp(trip, all);
      expect(payments.length).toBeLessThanOrEqual(Math.max(0, trip.people.length - 1));
      expect(isSquare(afterPaying(all, payments))).toBe(true);
      for (const p of payments) {
        expect(p.amountCents).toBeGreaterThan(0);
        expect(Number.isInteger(p.amountCents)).toBe(true);
        expect(p.from).not.toBe(p.to);
      }
    }
  });

  // Requirement 3
  it('needs 7 payments at most for 8 people', () => {
    const ids = Array.from({ length: 8 }, (_, i) => `p${i}`);
    const costs = ids.map((id, i) => cost(`c${i}`, 1000 * (i + 1) + i, id, ids.slice(0, i + 1)));
    const trip = tripWith(
      ids.map((id) => `Person ${id}`),
      costs,
    );
    const payments = settleUp(trip);
    expect(payments.length).toBeLessThanOrEqual(7);
    expect(isSquare(afterPaying(balances(trip), payments))).toBe(true);
  });
});

describe('mark as paid and undo', () => {
  const base = () =>
    tripWith(['Sanne', 'Daan', 'Noor'], [cost('c1', 1000, 'p0', ['p0', 'p1', 'p2'])]);

  it('saves the payment as a payback that moves both balances by its amount', () => {
    const trip = base();
    const [first] = settleUp(trip);
    const paid = markAsPaid(trip, first!, '2026-06-15', 'pb1');

    expect(paid.paybacks).toEqual([
      { id: 'pb1', from: 'p1', to: 'p0', amountCents: 333, date: '2026-06-15' },
    ]);
    expect(balances(paid).get('p1')).toBe(0);
    expect(balances(paid).get('p0')).toBe(333);
    expect(balances(paid).get('p2')).toBe(-333);
    expect(settleUp(paid)).toEqual([{ from: 'p2', to: 'p0', amountCents: 333 }]);
    // The trip it came from is left as it was.
    expect(trip.paybacks).toEqual([]);
  });

  // Requirement 5
  it('leaves everyone square once every payment is marked as paid', () => {
    for (const trip of randomTrips(200)) {
      const paid = markAll(trip);
      expect(isSquare(balances(paid))).toBe(true);
      expect(settleUp(paid)).toEqual([]);
    }
  });

  // Requirement 5
  it('brings the payment back on undo', () => {
    const trip = base();
    const paid = markAll(trip);
    expect(isSquare(balances(paid))).toBe(true);

    const undone = undoPayback(paid, 'pb1');
    expect(undone.paybacks.map((p) => p.id)).toEqual(['pb0']);
    expect(settleUp(undone)).toEqual([{ from: 'p2', to: 'p0', amountCents: 333 }]);

    const all = undoPayback(undone, 'pb0');
    expect(settleUp(all)).toEqual(settleUp(trip));
    expect(undoPayback(all, 'missing')).toEqual(all);
  });

  // Requirement 6
  it('gives a correct new list when a cost is added after a payback', () => {
    let trip = markAll(base());
    expect(isSquare(balances(trip))).toBe(true);

    // Noor pays €30 for all three after everyone settled up.
    trip = { ...trip, costs: [...trip.costs, cost('c2', 3000, 'p2', ['p0', 'p1', 'p2'])] };
    const all = balances(trip);
    expect(all).toEqual(
      new Map([
        ['p0', -1000],
        ['p1', -1000],
        ['p2', 2000],
      ]),
    );
    expect(sum(all)).toBe(0);
    expect(settleUp(trip)).toEqual([
      { from: 'p0', to: 'p2', amountCents: 1000 },
      { from: 'p1', to: 'p2', amountCents: 1000 },
    ]);
    expect(isSquare(balances(markAll(trip)))).toBe(true);
  });

  it('lists the payback marked last first', () => {
    const paid = markAll(
      tripWith(['Sanne', 'Daan', 'Noor'], [cost('c1', 1000, 'p0', ['p0', 'p1', 'p2'])]),
    );
    expect(paybacksNewestFirst(paid.paybacks).map((p) => p.id)).toEqual(['pb1', 'pb0']);
    expect(paid.paybacks.map((p) => p.id)).toEqual(['pb0', 'pb1']);
  });

  it('keeps someone on a payback from being removed until it is undone', () => {
    const paid = markAll(tripWith(['Sanne', 'Daan'], [cost('c1', 1000, 'p0', ['p0', 'p1'])]));
    const cleared = { ...paid, costs: [] };
    expect(personUsage(cleared, 'p1')).toEqual({ costs: 0, paybacks: 1 });
    expect(removePerson(cleared, 'p1')).toMatchObject({
      ok: false,
      error: expect.stringMatching(/on a payback\. Undo it on Balances first/),
    });
    expect(removePerson(undoPayback(cleared, 'pb0'), 'p1').ok).toBe(true);
  });
});
