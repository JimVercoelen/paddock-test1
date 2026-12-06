import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderAddCost } from './addCost';
import type { Cost, Trip } from './trip';

const trip: Trip = {
  name: 'Weekend in the hills',
  friends: [
    { id: 'f1', name: 'Sam' },
    { id: 'f2', name: 'Lou' },
    { id: 'f3', name: 'Ada' },
  ],
  costs: [{ id: 'c1', what: 'Groceries', amountCents: 4200, paidBy: 'f2', joinedBy: ['f1', 'f2'] }],
};

function type(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

function screen(cost?: Cost) {
  const onSave = vi.fn();
  const onRemove = vi.fn();
  const onBack = vi.fn();
  const root = renderAddCost({ trip, cost, onSave, onRemove, onBack });
  document.body.replaceChildren(root);
  const q = <T extends Element = HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const qa = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll(sel)] as T[];
  const boxes = () => qa<HTMLInputElement>('.tick-box');
  return {
    root,
    onSave,
    onRemove,
    onBack,
    title: () => q('h1.frame-title').textContent,
    what: () => q<HTMLInputElement>('input[name="cost-what"]'),
    amount: () => q<HTMLInputElement>('input[name="cost-amount"]'),
    chips: () => qa<HTMLButtonElement>('.chip'),
    picked: () => qa('.chip.is-picked').map((c) => c.textContent),
    boxes,
    ticked: () => boxes().map((b) => b.checked),
    tick: (i: number, on: boolean) => {
      const b = boxes()[i];
      b.checked = on;
      b.dispatchEvent(new Event('change'));
    },
    shares: () => qa('.share').map((s) => s.textContent),
    tickAll: () => q<HTMLButtonElement>('.tick-all'),
    save: () => q<HTMLButtonElement>('.main-button').click(),
    saveLabel: () => q('.main-button').textContent,
    remove: () => root.querySelector<HTMLButtonElement>('.remove-cost'),
    error: (id: string) => {
      const e = q(`#${id}`);
      return e.hidden ? '' : e.textContent;
    },
  };
}

describe('Add a cost screen', () => {
  beforeEach(() => {
    document.body.replaceChildren();
  });

  describe('a new cost (Done when 1)', () => {
    it('shows "Add a cost", empty fields, the first friend paid, everyone ticked', () => {
      const s = screen();
      expect(s.title()).toBe('Add a cost');
      expect(s.what().value).toBe('');
      expect(s.amount().value).toBe('');
      expect(s.chips().map((c) => c.textContent)).toEqual(['Sam', 'Lou', 'Ada']);
      expect(s.picked()).toEqual(['Sam']);
      expect(s.ticked()).toEqual([true, true, true]);
      expect(s.tickAll().textContent).toBe('Untick all');
      expect(s.saveLabel()).toBe('Add cost');
      expect(s.remove()).toBeNull();
    });

    it('picks one payer at a time with the name chips', () => {
      const s = screen();
      s.chips()[2].click();
      expect(s.picked()).toEqual(['Ada']);
      expect(s.chips()[2].getAttribute('aria-checked')).toBe('true');
      expect(s.chips()[0].getAttribute('aria-checked')).toBe('false');
    });

    it('Untick all clears the list, Tick all ticks everyone again', () => {
      const s = screen();
      s.tickAll().click();
      expect(s.ticked()).toEqual([false, false, false]);
      expect(s.tickAll().textContent).toBe('Tick all');
      s.tick(1, true);
      expect(s.tickAll().textContent).toBe('Tick all');
      s.tickAll().click();
      expect(s.ticked()).toEqual([true, true, true]);
    });

    it('saves the cost in cents with who paid and who joined in trip order', () => {
      const s = screen();
      type(s.what(), 'Dinner');
      type(s.amount(), '12,50');
      s.chips()[1].click();
      s.tick(0, false);
      s.tick(0, true);
      s.save();
      expect(s.onSave).toHaveBeenCalledOnce();
      const saved: Cost = s.onSave.mock.calls[0][0];
      expect(saved).toMatchObject({ what: 'Dinner', amountCents: 1250, paidBy: 'f2', joinedBy: ['f1', 'f2', 'f3'] });
    });
  });

  describe('shares as you type (Done when 2, 7)', () => {
    it('shows no shares before an amount is typed', () => {
      expect(screen().shares()).toEqual(['', '', '']);
    });

    it('splits €10 among 3 as €3.34, €3.33, €3.33: the first ticked gets the extra cent', () => {
      const s = screen();
      type(s.amount(), '10');
      expect(s.shares()).toEqual(['€3.34', '€3.33', '€3.33']);
    });

    it('gives the extra cent to the first ticked, not the first friend', () => {
      const s = screen();
      type(s.amount(), '0.05');
      s.tick(0, false);
      expect(s.shares()).toEqual(['', '€0.03', '€0.02']);
    });

    it('hands 2 leftover cents out one each: €0.11 among 3 is €0.04, €0.04, €0.03 (ONE-5)', () => {
      const s = screen();
      type(s.amount(), '0.11');
      expect(s.shares()).toEqual(['€0.04', '€0.04', '€0.03']);
    });

    it('updates the shares as people are ticked and the amount changes', () => {
      const s = screen();
      type(s.amount(), '9');
      expect(s.shares()).toEqual(['€3.00', '€3.00', '€3.00']);
      s.tick(2, false);
      expect(s.shares()).toEqual(['€4.50', '€4.50', '']);
      type(s.amount(), '9.5');
      expect(s.shares()).toEqual(['€4.75', '€4.75', '']);
      type(s.amount(), 'abc');
      expect(s.shares()).toEqual(['', '', '']);
    });

    it('shows each share in euro with two decimals', () => {
      const s = screen();
      type(s.amount(), '1234.5');
      for (const share of s.shares()) expect(share).toMatch(/^€\d{1,3}(,\d{3})*\.\d{2}$/);
    });
  });

  describe('refusals once Add cost is tapped (Done when 5)', () => {
    it('shows none before Add cost is tapped', () => {
      const s = screen();
      s.tickAll().click();
      expect(s.error('cost-amount-error')).toBe('');
      expect(s.error('cost-joined-error')).toBe('');
    });

    it('refuses no amount, nobody joined and no name, and does not save', () => {
      const s = screen();
      s.tickAll().click();
      s.save();
      expect(s.onSave).not.toHaveBeenCalled();
      expect(s.error('cost-what-error')).toBe('Say what the cost was');
      expect(s.error('cost-amount-error')).toBe('Give the cost an amount');
      expect(s.error('cost-joined-error')).toBe('Tick at least one person who joined');
      expect(s.amount().getAttribute('aria-invalid')).toBe('true');
      expect(document.activeElement).toBe(s.what());
    });

    it.each([
      ['0', 'The amount must be more than €0'],
      ['-4', 'Type an amount in euro, like 12.50'],
      ['12.345', 'Type an amount in euro, like 12.50'],
      ['2000000', 'Type an amount in euro, like 12.50'],
    ])('refuses the amount "%s"', (amount, message) => {
      const s = screen();
      type(s.what(), 'Dinner');
      type(s.amount(), amount);
      s.save();
      expect(s.onSave).not.toHaveBeenCalled();
      expect(s.error('cost-amount-error')).toBe(message);
      expect(document.activeElement).toBe(s.amount());
    });

    it('clears a refusal as soon as it is fixed', () => {
      const s = screen();
      type(s.what(), 'Dinner');
      s.tickAll().click();
      s.save();
      s.tick(1, true);
      expect(s.error('cost-joined-error')).toBe('');
      type(s.amount(), '5');
      expect(s.error('cost-amount-error')).toBe('');
      s.save();
      expect(s.onSave).toHaveBeenCalledOnce();
    });
  });

  describe('changing or removing a cost (Done when 4)', () => {
    it('opens as "Change a cost" with its values filled in and "Remove this cost"', () => {
      const s = screen(trip.costs[0]);
      expect(s.title()).toBe('Change a cost');
      expect(s.what().value).toBe('Groceries');
      expect(s.amount().value).toBe('42.00');
      expect(s.picked()).toEqual(['Lou']);
      expect(s.ticked()).toEqual([true, true, false]);
      expect(s.shares()).toEqual(['€21.00', '€21.00', '']);
      expect(s.saveLabel()).toBe('Save');
      expect(s.remove()?.textContent).toBe('Remove this cost');
    });

    it('saves the change under the same id', () => {
      const s = screen(trip.costs[0]);
      type(s.amount(), '50');
      s.save();
      expect(s.onSave.mock.calls[0][0]).toMatchObject({ id: 'c1', amountCents: 5000 });
    });

    it('"Remove this cost" removes it straight away, without asking', () => {
      const confirm = vi.spyOn(window, 'confirm');
      const s = screen(trip.costs[0]);
      s.remove()?.click();
      expect(s.onRemove).toHaveBeenCalledWith('c1');
      expect(confirm).not.toHaveBeenCalled();
      confirm.mockRestore();
    });

    it('"← Trip" goes back without saving', () => {
      const s = screen(trip.costs[0]);
      s.root.querySelector<HTMLButtonElement>('.frame-back')?.click();
      expect(s.onBack).toHaveBeenCalledOnce();
      expect(s.onSave).not.toHaveBeenCalled();
    });
  });

  it('shows names and what it was as text, never as markup', () => {
    const s = screen({ ...trip.costs[0], what: '<b>Fuel</b>' });
    expect(s.what().value).toBe('<b>Fuel</b>');
    expect(s.root.querySelector('b')).toBeNull();
  });
});
