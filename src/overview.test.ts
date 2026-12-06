import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderOverview } from './overview';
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
    { id: 'c1', what: 'Groceries', amountCents: 8020, paidBy: 'f1', joinedBy: ['f1', 'f2', 'f3', 'f4'] },
    { id: 'c2', what: 'Fuel', amountCents: 4200, paidBy: 'f2', joinedBy: ['f2'] },
  ],
};

function screen(t: Trip = trip, saved = true) {
  const onAddCost = vi.fn();
  const onOpenCost = vi.fn();
  const onFriends = vi.fn();
  const onBalances = vi.fn();
  const root = renderOverview({ trip: t, saved, onAddCost, onOpenCost, onFriends, onBalances });
  document.body.replaceChildren(root);
  const text = (sel: string) => [...root.querySelectorAll(sel)].map((e) => e.textContent);
  return { root, onAddCost, onOpenCost, onFriends, onBalances, text };
}

describe('Trip overview', () => {
  beforeEach(() => {
    document.body.replaceChildren();
  });

  it('shows the trip name and the trip total on the teal card (Done when 3)', () => {
    const s = screen();
    expect(s.text('h1')).toEqual(['Weekend in the hills']);
    expect(s.root.querySelector('.total-card')).not.toBeNull();
    expect(s.text('.total-amount')).toEqual(['€122.20']);
    expect(s.text('.total-detail')).toEqual(['4 friends · 2 costs']);
  });

  it('lists every cost with its amount, payer initial and how many joined', () => {
    const s = screen();
    expect(s.text('.cost-what')).toEqual(['Groceries', 'Fuel']);
    expect(s.text('.cost-amount')).toEqual(['€80.20', '€42.00']);
    expect(s.text('.cost-row .initial')).toEqual(['S', 'L']);
    expect(s.text('.cost-detail')).toEqual(['Sam paid · 4 joined', 'Lou paid · 1 joined']);
  });

  it('opens a cost when it is tapped (Done when 4)', () => {
    const s = screen();
    s.root.querySelectorAll<HTMLButtonElement>('.cost-open')[1].click();
    expect(s.onOpenCost).toHaveBeenCalledWith(trip.costs[1]);
  });

  it('"Add a cost" at the bottom and "Friends" lead on', () => {
    const s = screen();
    const main = s.root.querySelector<HTMLButtonElement>('.main-button')!;
    expect(main.textContent).toBe('Add a cost');
    main.click();
    expect(s.onAddCost).toHaveBeenCalledOnce();
    s.root.querySelector<HTMLButtonElement>('.link-button')?.click();
    expect(s.onFriends).toHaveBeenCalledOnce();
  });

  it('"See balances" on the teal total card opens the balances', () => {
    const s = screen();
    const link = s.root.querySelector<HTMLButtonElement>('.total-card .total-link')!;
    expect(link.textContent).toBe('See balances');
    link.click();
    expect(s.onBalances).toHaveBeenCalledOnce();
    expect(s.onAddCost).not.toHaveBeenCalled();
  });

  it('with no costs, shows €0.00 and the dashed "Add your first cost" card', () => {
    const s = screen({ ...trip, costs: [] });
    expect(s.text('.total-amount')).toEqual(['€0.00']);
    expect(s.text('.total-detail')).toEqual(['4 friends · 0 costs']);
    expect(s.root.querySelector('.cost-list')).toBeNull();
    expect(s.text('.empty-card-title')).toEqual(['No costs yet']);
    expect(s.text('.empty-card-action')).toEqual(['Add your first cost']);
    s.root.querySelector<HTMLButtonElement>('.empty-card')?.click();
    expect(s.onAddCost).toHaveBeenCalledOnce();
  });

  it('says "1 cost" for one cost', () => {
    const s = screen({ ...trip, costs: [trip.costs[1]] });
    expect(s.text('.total-detail')).toEqual(['4 friends · 1 cost']);
  });

  it('warns when the browser refused to save', () => {
    expect(screen(trip, false).text('.save-warning')).toEqual([
      "This browser didn't let the trip be saved on this device.",
    ]);
    expect(screen(trip, true).root.querySelector('.save-warning')).toBeNull();
  });

  it('shows what it was as text, never as markup', () => {
    const s = screen({ ...trip, costs: [{ ...trip.costs[0], what: '<b>Fuel</b>' }] });
    expect(s.text('.cost-what')).toEqual(['<b>Fuel</b>']);
    expect(s.root.querySelector('.cost-list b')).toBeNull();
  });
});
