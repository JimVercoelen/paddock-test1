import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { App } from '../App';
import { STORAGE_KEY } from '../trips/storage';
import { addPerson, createTrip } from '../trips/trips';
import type { Cost, Trip } from '../trips/types';

function type(input: HTMLElement, text: string) {
  fireEvent.change(input, { target: { value: text } });
}

function savedTrip(extra: Partial<Trip> = {}, names = ['Sanne', 'Daan', 'Noor']): Trip {
  let trip = createTrip('Ardennes weekend', new Date('2026-06-01T10:00:00Z'), 'trip-1');
  names.forEach((name, i) => {
    const result = addPerson(trip, name, `p${i}`);
    if (!result.ok) throw new Error(result.error);
    trip = result.trip;
  });
  return { ...trip, ...extra };
}

function cost(id: string, what: string, amountCents: number, extra: Partial<Cost> = {}): Cost {
  return {
    id,
    what,
    amountCents,
    paidBy: 'p0',
    joinedBy: ['p0', 'p1', 'p2'],
    date: '2026-06-12',
    ...extra,
  };
}

/** Saves the trip, opens the page and goes to its Costs tab. */
function openCosts(extra: Partial<Trip> = {}, names?: string[]) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: 1, trips: [savedTrip(extra, names)] }),
  );
  const view = render(<App />);
  fireEvent.click(screen.getByText('Ardennes weekend'));
  fireEvent.click(screen.getByRole('tab', { name: 'Costs' }));
  expect(screen.getByRole('heading', { level: 1, name: 'Costs' })).toBeInTheDocument();
  return view;
}

function saved(): Trip {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)!).trips[0];
}

/** Each cost row's text, top to bottom. */
function rows() {
  return within(screen.getByRole('list', { name: 'Costs' }))
    .getAllByRole('listitem')
    .map((li) => li.textContent);
}

/** The share shown next to each person in "Who joined". */
function shares() {
  const group = screen.getByRole('group', { name: 'Who joined' });
  return within(group)
    .getAllByRole('checkbox')
    .map((box) => {
      const row = box.closest('label')!;
      return [
        row.querySelector('.row-title')!.textContent,
        row.querySelector('.amount')!.textContent,
      ];
    });
}

describe('Costs screen', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows the empty state with Add a cost', () => {
    openCosts();
    expect(screen.getByRole('heading', { name: 'No costs yet' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a cost' })).toBeInTheDocument();
  });

  it('asks for the group first when the trip has nobody yet', () => {
    openCosts({}, []);
    expect(screen.getByText(/Add the group on People first/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add a cost' })).not.toBeInTheDocument();
  });

  it('shows the trip total and the costs newest first with payer, who joined and date', () => {
    openCosts({
      costs: [
        cost('c1', 'Cabin deposit', 9600),
        cost('c2', 'Fuel', 4050, { paidBy: 'p1', joinedBy: ['p1', 'p2'], date: '2026-06-13' }),
      ],
    });

    expect(screen.getByText('€136.50')).toBeInTheDocument();
    expect(screen.getByText('2 costs · tap one to edit or delete it')).toBeInTheDocument();
    expect(rows()).toEqual([
      expect.stringMatching(/Fuel.*Daan paid · Daan, Noor · Sat 13 Jun.*€40\.50/),
      expect.stringMatching(/Cabin deposit.*Sanne paid · Everyone · Fri 12 Jun.*€96\.00/),
    ]);
  });

  // Requirement 4
  it('starts a new cost with everyone ticked and updates the share each as people are ticked', () => {
    openCosts();
    fireEvent.click(screen.getByRole('button', { name: 'Add a cost' }));
    expect(screen.getByRole('heading', { level: 1, name: 'New cost' })).toBeInTheDocument();

    const group = screen.getByRole('group', { name: 'Who joined' });
    within(group)
      .getAllByRole('checkbox')
      .forEach((box) => expect(box).toBeChecked());
    expect(shares()).toEqual([
      ['Sanne', ''],
      ['Daan', ''],
      ['Noor', ''],
    ]);

    type(screen.getByLabelText('Amount'), '10');
    expect(shares()).toEqual([
      ['Sanne', '€3.34'],
      ['Daan', '€3.33'],
      ['Noor', '€3.33'],
    ]);

    fireEvent.click(within(group).getByRole('checkbox', { name: /Daan/ }));
    expect(shares()).toEqual([
      ['Sanne', '€5.00'],
      ['Daan', ''],
      ['Noor', '€5.00'],
    ]);

    fireEvent.click(within(group).getByRole('checkbox', { name: /Sanne/ }));
    expect(shares()).toEqual([
      ['Sanne', ''],
      ['Daan', ''],
      ['Noor', '€10.00'],
    ]);

    fireEvent.click(within(group).getByRole('button', { name: 'Tick everyone' }));
    expect(shares()[0]).toEqual(['Sanne', '€3.34']);
  });

  // Requirement 1
  it('shows the errors and saves nothing without an amount, a payer or anyone ticked', () => {
    openCosts();
    fireEvent.click(screen.getByRole('button', { name: 'Add a cost' }));
    type(screen.getByLabelText('What'), 'Groceries');
    type(screen.getByLabelText('Amount'), '0');
    const group = screen.getByRole('group', { name: 'Who joined' });
    within(group)
      .getAllByRole('checkbox')
      .forEach((box) => fireEvent.click(box));
    fireEvent.click(screen.getByRole('button', { name: 'Save cost' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Fix 3 things to save this cost.');
    expect(screen.getByText('Enter an amount above €0.00')).toBeInTheDocument();
    expect(screen.getByText('Pick who paid')).toBeInTheDocument();
    expect(screen.getByText('Tick at least one person who joined')).toBeInTheDocument();
    expect(screen.getByLabelText('Amount')).toHaveAttribute('aria-invalid', 'true');
    expect(saved().costs).toEqual([]);

    // Fixing a field clears its error.
    fireEvent.click(screen.getByRole('radio', { name: 'Daan' }));
    expect(screen.queryByText('Pick who paid')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Fix 2 things to save this cost.');
  });

  // Requirements 2 and 3
  it('adds a cost typed with a comma as €12.50 and keeps it after a reload', () => {
    const view = openCosts();
    fireEvent.click(screen.getByRole('button', { name: 'Add a cost' }));
    type(screen.getByLabelText('What'), 'Groceries');
    type(screen.getByLabelText('Amount'), '12,50');
    fireEvent.click(screen.getByRole('radio', { name: 'Noor' }));
    type(screen.getByLabelText('Date'), '2026-06-13');
    fireEvent.click(screen.getByRole('button', { name: 'Save cost' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Costs' })).toBeInTheDocument();
    expect(rows()).toEqual([
      expect.stringMatching(/Groceries.*Noor paid · Everyone · Sat 13 Jun.*€12\.50/),
    ]);
    expect(saved().costs[0]).toMatchObject({
      what: 'Groceries',
      amountCents: 1250,
      paidBy: 'p2',
      joinedBy: ['p0', 'p1', 'p2'],
      date: '2026-06-13',
    });

    view.unmount();
    render(<App />);
    fireEvent.click(screen.getByText('Ardennes weekend'));
    fireEvent.click(screen.getByRole('tab', { name: 'Costs' }));
    expect(rows()).toEqual([expect.stringMatching(/Groceries.*€12\.50/)]);
  });

  // Requirement 3
  it('opens a cost to edit it, with its saved values filled in', () => {
    openCosts({ costs: [cost('c1', 'Cabin deposit', 9600, { joinedBy: ['p0', 'p2'] })] });
    fireEvent.click(screen.getByRole('button', { name: /Cabin deposit/ }));

    expect(screen.getByRole('heading', { level: 1, name: 'Edit cost' })).toBeInTheDocument();
    expect(screen.getByLabelText('What')).toHaveValue('Cabin deposit');
    expect(screen.getByLabelText('Amount')).toHaveValue('96.00');
    expect(screen.getByRole('radio', { name: 'Sanne' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Daan/ })).not.toBeChecked();

    type(screen.getByLabelText('Amount'), '120.5');
    fireEvent.click(screen.getByRole('button', { name: 'Save cost' }));

    expect(rows()).toEqual([expect.stringMatching(/Cabin deposit.*Sanne, Noor.*€120\.50/)]);
    expect(saved().costs).toEqual([
      {
        id: 'c1',
        what: 'Cabin deposit',
        amountCents: 12050,
        paidBy: 'p0',
        joinedBy: ['p0', 'p2'],
        date: '2026-06-12',
      },
    ]);
  });

  // Requirement 3
  it('deletes a cost only after confirming it', () => {
    openCosts({ costs: [cost('c1', 'Cabin deposit', 9600), cost('c2', 'Fuel', 4000)] });
    fireEvent.click(screen.getByRole('button', { name: /Fuel/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete cost' }));

    const sheet = screen.getByRole('dialog', { name: 'Delete “Fuel”?' });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Keep it' }));
    expect(saved().costs).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Delete cost' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Costs' })).toBeInTheDocument();
    expect(rows()).toEqual([expect.stringMatching(/Cabin deposit/)]);
    expect(saved().costs.map((c) => c.id)).toEqual(['c1']);
  });

  it('goes back to Costs without saving from ‹ Costs', () => {
    openCosts({ costs: [cost('c1', 'Cabin deposit', 9600)] });
    fireEvent.click(screen.getByRole('button', { name: /Cabin deposit/ }));
    type(screen.getByLabelText('Amount'), '1');
    fireEvent.click(screen.getByRole('button', { name: '‹ Costs' }));

    expect(rows()).toEqual([expect.stringMatching(/€96\.00/)]);
    expect(saved().costs[0]?.amountCents).toBe(9600);
  });
});
