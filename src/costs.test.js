import { describe, expect, test } from 'vitest';
import {
  addCost,
  changeCost,
  costForm,
  costLine,
  costsLabel,
  costsNewestFirst,
  createTrip,
  newCostForm,
  removeCost,
  splitHint,
  totalCents,
  validateCost,
} from './trips.js';

const counter = () => {
  let n = 0;
  return () => `id-${++n}`;
};

const trip = () => createTrip({ name: 'Ardennes', names: ['Anna', 'Ben', 'Cleo'] }, counter());

const filled = (t, changes = {}) => ({ ...newCostForm(t), what: 'Dinner', amount: '90', paidBy: t.people[0].id, ...changes });

const withCosts = () => {
  const t = trip();
  const first = addCost(t, filled(t), 9000, () => 'c1');
  return addCost(first, filled(t, { what: 'Fuel', paidBy: t.people[1].id }), 4250, () => 'c2');
};

test('a new cost starts with nobody paying and everyone joining', () => {
  const t = trip();
  expect(newCostForm(t)).toEqual({ what: '', amount: '', paidBy: null, joinedBy: t.people.map((p) => p.id) });
});

describe('checking a cost', () => {
  test('a filled in cost is accepted', () => {
    const t = trip();
    expect(validateCost(t, filled(t))).toMatchObject({ ok: true, cents: 9000 });
  });

  test('every wrong field gets its own message', () => {
    const t = trip();
    const result = validateCost(t, { what: '  ', amount: '0', paidBy: null, joinedBy: [] });
    expect(result.ok).toBe(false);
    expect(result.errors).toEqual({
      what: 'Say what it was.',
      amount: 'Use an amount above zero.',
      paidBy: 'Pick who paid.',
      joinedBy: 'Tick at least one person.',
    });
  });

  test('someone who is not on the trip cannot pay or join', () => {
    const t = trip();
    const result = validateCost(t, filled(t, { paidBy: 'gone', joinedBy: ['gone'] }));
    expect(result.errors.paidBy).toBe('Pick who paid.');
    expect(result.errors.joinedBy).toBe('Tick at least one person.');
  });
});

describe('the costs of a trip', () => {
  test('a cost is added trimmed, with its joiners in the order of the trip', () => {
    const t = trip();
    const [anna, , cleo] = t.people;
    const added = addCost(
      t,
      filled(t, { what: ' Dinner ', joinedBy: [cleo.id, anna.id] }),
      9000,
      () => 'c1',
      () => new Date('2026-12-07T20:00:00Z'),
    );
    expect(added.costs).toEqual([
      {
        id: 'c1',
        what: 'Dinner',
        amountCents: 9000,
        paidBy: anna.id,
        joinedBy: [anna.id, cleo.id],
        createdAt: '2026-12-07T20:00:00.000Z',
      },
    ]);
    expect(t.costs).toEqual([]);
  });

  test('they are listed newest first', () => {
    expect(costsNewestFirst(withCosts()).map((c) => c.what)).toEqual(['Fuel', 'Dinner']);
  });

  test('a cost opens filled in', () => {
    const t = withCosts();
    expect(costForm(t.costs[0])).toEqual({
      what: 'Dinner',
      amount: '90.00',
      paidBy: t.people[0].id,
      joinedBy: t.people.map((p) => p.id),
    });
  });

  test('changing a cost changes only that one and keeps its place', () => {
    const t = withCosts();
    const changed = changeCost(t, 'c1', filled(t, { what: 'Lunch', joinedBy: [t.people[1].id] }), 1500);
    expect(changed.costs.map((c) => c.what)).toEqual(['Lunch', 'Fuel']);
    expect(changed.costs[0]).toMatchObject({ id: 'c1', amountCents: 1500, joinedBy: [t.people[1].id] });
    expect(changed.costs[0].createdAt).toBe(t.costs[0].createdAt);
    expect(changed.costs[1]).toEqual(t.costs[1]);
  });

  test('removing a cost takes only that one away', () => {
    expect(removeCost(withCosts(), 'c1').costs.map((c) => c.id)).toEqual(['c2']);
  });

  test('the number of costs and their total follow every change', () => {
    const t = withCosts();
    expect(totalCents(t)).toBe(13250);
    expect(costsLabel(t)).toBe('2 costs · €132.50');
    expect(costsLabel(t, { inTotal: true })).toBe('2 costs · €132.50 in total');
    expect(costsLabel(changeCost(t, 'c1', filled(t), 1000))).toBe('2 costs · €52.50');
    expect(costsLabel(removeCost(t, 'c1'))).toBe('1 cost · €42.50');
    expect(costsLabel(removeCost(removeCost(t, 'c1'), 'c2'), { inTotal: true })).toBe('no costs yet');
  });

  test('a cost says who paid and who joined', () => {
    const t = withCosts();
    const [anna, , cleo] = t.people;
    expect(costLine(t, t.costs[0])).toBe('Anna paid · everyone');
    expect(costLine(t, { ...t.costs[0], joinedBy: [cleo.id, anna.id] })).toBe('Anna paid · Anna, Cleo');
  });

  test('the form says how a cost is split', () => {
    const t = trip();
    const ids = t.people.map((p) => p.id);
    expect(splitHint(t, ids)).toBe('Split equally among these 3.');
    expect(splitHint(t, ids.slice(0, 1))).toBe('Only one person joined, so they carry it all.');
    expect(splitHint(t, [])).toBe(null);
  });
});
