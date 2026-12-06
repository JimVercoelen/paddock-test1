import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderBalances } from './balancesScreen';
import type { Trip } from './trip';

const friends = [
  { id: 'f1', name: 'Sam' },
  { id: 'f2', name: 'Lou' },
  { id: 'f3', name: 'Ada' },
  { id: 'f4', name: 'Kit' },
];

const trip: Trip = {
  name: 'Weekend in the hills',
  friends,
  costs: [
    { id: 'c1', what: 'Groceries', amountCents: 8020, paidBy: 'f1', joinedBy: ['f1', 'f2', 'f3', 'f4'] },
    { id: 'c2', what: 'Fuel', amountCents: 4200, paidBy: 'f2', joinedBy: ['f2'] },
  ],
};

function screen(t: Trip = trip) {
  const onBack = vi.fn();
  const root = renderBalances({ trip: t, onBack });
  document.body.replaceChildren(root);
  const text = (sel: string) => [...root.querySelectorAll(sel)].map((e) => e.textContent);
  return { root, onBack, text };
}

describe('Balances and settle up', () => {
  beforeEach(() => {
    document.body.replaceChildren();
  });

  it('shows the payments first on the dark card, e.g. "Sam pays Lou €42.00" (Done when 1)', () => {
    const s = screen({
      name: 'Beach weekend',
      friends: friends.slice(0, 3),
      costs: [{ id: 'c1', what: 'Fuel', amountCents: 4200, paidBy: 'f2', joinedBy: ['f1'] }],
    });
    const card = s.root.querySelector('.payments-card');
    expect(card).not.toBeNull();
    expect(s.text('.payments-label')).toEqual(['1 payment to settle up']);
    expect(s.text('.payment-who')).toEqual(['Sam pays Lou']);
    expect(s.text('.payment-amount')).toEqual(['€42.00']);
    // The payments come before the list of people.
    const first = s.root.querySelector('.payments-card, .balance-list');
    expect(first).toBe(card);
  });

  it('gives the fewest payments, group by group (Done when 1)', () => {
    // Sam and Lou settle among themselves, Ada and Kit among themselves: 2 payments, not 3.
    const s = screen({
      ...trip,
      costs: [
        { id: 'c1', what: 'Tickets', amountCents: 1000, paidBy: 'f2', joinedBy: ['f1'] },
        { id: 'c2', what: 'Dinner', amountCents: 3000, paidBy: 'f4', joinedBy: ['f3'] },
      ],
    });
    expect(s.text('.payments-label')).toEqual(['2 payments to settle up']);
    expect(s.text('.payment-who')).toEqual(['Sam pays Lou', 'Ada pays Kit']);
    expect(s.text('.payment-amount')).toEqual(['€10.00', '€30.00']);
  });

  it('shows each person with what they paid, their share and their balance (Done when 2)', () => {
    const s = screen();
    expect(s.text('.balance-name')).toEqual(['Sam', 'Lou', 'Ada', 'Kit']);
    expect(s.text('.balance-row .initial')).toEqual(['S', 'L', 'A', 'K']);
    expect(s.text('.balance-detail')).toEqual([
      'Paid €80.20 · Share €20.05',
      'Paid €42.00 · Share €62.05',
      'Paid €0.00 · Share €20.05',
      'Paid €0.00 · Share €20.05',
    ]);
    expect(s.text('.balance-amount')).toEqual(['€60.15', '€20.05', '€20.05', '€20.05']);
    expect(s.text('.balance-state')).toEqual(['is owed', 'owes', 'owes', 'owes']);
    expect(s.text('.payment-who')).toEqual(['Lou pays Sam', 'Ada pays Sam', 'Kit pays Sam']);
  });

  it('marks who is owed (teal) and who owes (amber) (Done when 2)', () => {
    const sides = [...screen().root.querySelectorAll('.balance-side')];
    expect(sides.map((e) => e.classList.contains('is-owed'))).toEqual([true, false, false, false]);
    expect(sides.map((e) => e.classList.contains('owes'))).toEqual([false, true, true, true]);
  });

  it('with no costs, shows only the teal "Everyone is even" card (Done when 4)', () => {
    const s = screen({ ...trip, costs: [] });
    expect(s.root.querySelector('.total-card.even-card')).not.toBeNull();
    expect(s.text('.even-title')).toEqual(['Everyone is even']);
    expect(s.root.querySelector('.payments-card')).toBeNull();
    expect(s.root.querySelector('.balance-list')).toBeNull();
  });

  it('with costs but nobody owing, shows "Everyone is even" and each person as even (Done when 4)', () => {
    const all = ['f1', 'f2', 'f3'];
    const s = screen({
      name: 'Beach weekend',
      friends: friends.slice(0, 3),
      costs: [
        { id: 'c1', what: 'Groceries', amountCents: 3000, paidBy: 'f1', joinedBy: all },
        { id: 'c2', what: 'Fuel', amountCents: 3000, paidBy: 'f2', joinedBy: all },
        { id: 'c3', what: 'Dinner', amountCents: 3000, paidBy: 'f3', joinedBy: all },
      ],
    });
    expect(s.text('.even-title')).toEqual(['Everyone is even']);
    expect(s.root.querySelector('.payments-card')).toBeNull();
    expect(s.text('.balance-state')).toEqual(['even', 'even', 'even']);
    expect(s.text('.balance-amount')).toEqual(['€0.00', '€0.00', '€0.00']);
  });

  it('works the sums out again from the trip it is given (Done when 3)', () => {
    expect(screen().text('.payment-who')).toEqual(['Lou pays Sam', 'Ada pays Sam', 'Kit pays Sam']);
    const changed: Trip = { ...trip, costs: [{ ...trip.costs[0], paidBy: 'f3' }, trip.costs[1]] };
    expect(screen(changed).text('.payment-who')).toEqual(['Sam pays Ada', 'Lou pays Ada', 'Kit pays Ada']);
  });

  it('"← Trip" goes back', () => {
    const s = screen();
    expect(s.text('h1')).toEqual(['Balances']);
    s.root.querySelector<HTMLButtonElement>('.frame-back')?.click();
    expect(s.onBack).toHaveBeenCalledOnce();
  });

  it('shows names as text, never as markup', () => {
    const s = screen({ ...trip, friends: [{ id: 'f1', name: '<b>Sam</b>' }, ...friends.slice(1)] });
    expect(s.text('.balance-name')[0]).toBe('<b>Sam</b>');
    expect(s.root.querySelector('b')).toBeNull();
  });
});
