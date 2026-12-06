import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderTripFriends } from './tripFriends';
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

function type(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

function screen(options: Partial<Parameters<typeof renderTripFriends>[0]> = {}) {
  const onSave = vi.fn();
  const root = renderTripFriends({ trip: null, onSave, ...options });
  document.body.replaceChildren(root);
  const q = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T & Element>(sel) as T;
  const qa = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll(sel)] as T[];
  return {
    root,
    onSave,
    title: () => q('h1.frame-title').textContent,
    nameInput: () => q<HTMLInputElement>('input[name="trip-name"]'),
    friendInputs: () => qa<HTMLInputElement>('.friend-input'),
    save: () => q<HTMLButtonElement>('.main-button').click(),
    saveLabel: () => q('.main-button').textContent,
    addButton: () => root.querySelector<HTMLButtonElement>('.add-friend-button'),
    addLimit: () => root.querySelector('.add-friend-limit')?.textContent ?? null,
    nameError: () => q('#trip-name-error'),
    friendsError: () => q('#friends-error'),
    rowErrors: () => qa('.friend-row .field-error').map((e) => (e.hidden ? '' : e.textContent)),
    rows: () => qa('.friend-row'),
  };
}

describe('Trip and friends screen', () => {
  beforeEach(() => {
    document.body.replaceChildren();
  });

  describe('starting a trip', () => {
    it('shows "Start a trip" with a name field, 3 empty friend rows and "Save trip"', () => {
      const s = screen();
      expect(s.title()).toBe('Start a trip');
      expect(s.nameInput().value).toBe('');
      expect(s.friendInputs().map((i) => i.value)).toEqual(['', '', '']);
      expect(s.saveLabel()).toBe('Save trip');
      expect(s.root.querySelector('.frame-back')).toBeNull();
    });

    it('shows no refusals before Save is tapped', () => {
      const s = screen();
      type(s.friendInputs()[0], 'Sam');
      expect(s.nameError().hidden).toBe(true);
      expect(s.friendsError().hidden).toBe(true);
    });

    it('saves a trip with a name and 3 friends', () => {
      const s = screen();
      type(s.nameInput(), 'Beach weekend');
      ['Sam', 'Lou', 'Ada'].forEach((n, i) => type(s.friendInputs()[i], n));
      s.save();
      expect(s.onSave).toHaveBeenCalledOnce();
      const saved: Trip = s.onSave.mock.calls[0][0];
      expect(saved.name).toBe('Beach weekend');
      expect(saved.friends.map((f) => f.name)).toEqual(['Sam', 'Lou', 'Ada']);
    });

    it('shows each friend\'s initial as they type', () => {
      const s = screen();
      type(s.friendInputs()[0], 'lou');
      expect(s.rows()[0].querySelector('.initial')?.textContent).toBe('L');
    });
  });

  describe('refusals, in red under the fields once Save is tapped', () => {
    it('refuses no name and fewer than 3 friends, and does not save', () => {
      const s = screen();
      type(s.friendInputs()[0], 'Sam');
      type(s.friendInputs()[1], 'Lou');
      s.save();
      expect(s.onSave).not.toHaveBeenCalled();
      expect(s.nameError().hidden).toBe(false);
      expect(s.nameError().textContent).toBe('Give the trip a name');
      expect(s.nameError().classList.contains('field-error')).toBe(true);
      expect(s.nameInput().getAttribute('aria-invalid')).toBe('true');
      expect(s.friendsError().textContent).toBe('A trip needs at least 3 friends');
      expect(document.activeElement).toBe(s.nameInput());
    });

    it('marks both friends with the same name, ignoring capitals and spaces', () => {
      const s = screen();
      type(s.nameInput(), 'Beach weekend');
      ['Sam', 'Lou', ' SAM '].forEach((n, i) => type(s.friendInputs()[i], n));
      s.save();
      expect(s.onSave).not.toHaveBeenCalled();
      expect(s.rowErrors()).toEqual(['Two friends have this name', '', 'Two friends have this name']);
    });

    it('clears a refusal as soon as it is fixed', () => {
      const s = screen();
      s.save();
      type(s.nameInput(), 'Beach weekend');
      expect(s.nameError().hidden).toBe(true);
      expect(s.nameInput().getAttribute('aria-invalid')).toBe('false');
    });
  });

  describe('adding and removing friends', () => {
    it('adds an empty row with "+ Add a friend"', () => {
      const s = screen();
      s.addButton()?.click();
      expect(s.friendInputs()).toHaveLength(4);
    });

    it('at 8 friends, "+ Add a friend" becomes "8 friends is the most for a trip"', () => {
      const s = screen();
      for (let i = 0; i < 5; i++) s.addButton()?.click();
      expect(s.friendInputs()).toHaveLength(8);
      expect(s.addButton()).toBeNull();
      expect(s.addLimit()).toBe('8 friends is the most for a trip');
    });

    it('removing a row brings "+ Add a friend" back', () => {
      const s = screen();
      for (let i = 0; i < 5; i++) s.addButton()?.click();
      s.rows()[7].querySelector<HTMLButtonElement>('.remove-friend')?.click();
      expect(s.friendInputs()).toHaveLength(7);
      expect(s.addButton()).not.toBeNull();
    });

    it('keeps what was typed in other rows when a row is removed', () => {
      const s = screen();
      ['Sam', 'Lou', 'Ada'].forEach((n, i) => type(s.friendInputs()[i], n));
      s.rows()[1].querySelector<HTMLButtonElement>('.remove-friend')?.click();
      expect(s.friendInputs().map((i) => i.value)).toEqual(['Sam', 'Ada']);
    });
  });

  describe('changing a saved trip', () => {
    it('shows the trip\'s name and friends, "← Trip" and "Save"', () => {
      const onBack = vi.fn();
      const s = screen({ trip, onBack });
      expect(s.title()).toBe('Trip and friends');
      expect(s.nameInput().value).toBe('Weekend in the hills');
      expect(s.friendInputs().map((i) => i.value)).toEqual(['Sam', 'Lou', 'Ada', 'Kit']);
      expect(s.saveLabel()).toBe('Save');
      s.root.querySelector<HTMLButtonElement>('.frame-back')?.click();
      expect(onBack).toHaveBeenCalledOnce();
    });

    it('a friend in any cost shows "Can\'t remove" with how many costs, instead of Remove', () => {
      const s = screen({ trip });
      const sides = s.rows().map((row) => ({
        cantRemove: row.querySelector('.cant-remove')?.textContent ?? null,
        remove: row.querySelector('.remove-friend') !== null,
      }));
      expect(sides).toEqual([
        { cantRemove: "Can't removein 2 costs", remove: false },
        { cantRemove: "Can't removein 2 costs", remove: false },
        { cantRemove: "Can't removein 1 cost", remove: false },
        { cantRemove: null, remove: true },
      ]);
    });

    it('adds a friend and keeps everyone\'s id', () => {
      const s = screen({ trip });
      s.addButton()?.click();
      type(s.friendInputs()[4], 'Noor');
      s.save();
      const saved: Trip = s.onSave.mock.calls[0][0];
      expect(saved.friends.slice(0, 4)).toEqual(trip.friends);
      expect(saved.friends[4].name).toBe('Noor');
      expect(saved.costs).toEqual(trip.costs);
    });

    it('removes a friend in no cost', () => {
      const s = screen({ trip });
      s.rows()[3].querySelector<HTMLButtonElement>('.remove-friend')?.click();
      s.save();
      const saved: Trip = s.onSave.mock.calls[0][0];
      expect(saved.friends.map((f) => f.id)).toEqual(['f1', 'f2', 'f3']);
    });
  });

  it('shows names as text, never as markup', () => {
    const s = screen({ trip: { ...trip, friends: [...trip.friends, { id: 'f5', name: '<b>Bo</b>' }] } });
    expect(s.friendInputs()[4].value).toBe('<b>Bo</b>');
    expect(s.root.querySelector('.friend-list b')).toBeNull();
  });
});
