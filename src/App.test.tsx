import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { App } from './App';
import { STORAGE_KEY } from './trips/storage';
import { addPerson, createTrip } from './trips/trips';
import type { Trip } from './trips/types';

function type(input: HTMLElement, text: string) {
  fireEvent.change(input, { target: { value: text } });
}

function createTripNamed(name: string) {
  type(screen.getByLabelText('Trip name'), name);
  fireEvent.click(screen.getByRole('button', { name: 'Create trip' }));
}

function addPeople(...names: string[]) {
  for (const name of names) {
    const input =
      screen.queryByLabelText('Name') ?? screen.getByRole('textbox', { name: 'Add a person' });
    type(input, name);
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
  }
}

function peopleNames() {
  const list = screen.queryByRole('list', { name: 'People on this trip' });
  if (!list) return [];
  return within(list)
    .getAllByRole('listitem')
    .map((li) => li.querySelector('.row-title')?.textContent);
}

function save(trips: Trip[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, trips }));
}

function savedTrip(names: string[], extra: Partial<Trip> = {}): Trip {
  let trip = createTrip('Ardennes weekend', new Date('2026-06-01T10:00:00Z'), 'trip-1');
  names.forEach((name, i) => {
    const result = addPerson(trip, name, `p${i}`);
    if (!result.ok) throw new Error(result.error);
    trip = result.trip;
  });
  return { ...trip, ...extra };
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows the empty trip list placeholder', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Trips' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'No trips yet' })).toBeInTheDocument();
    expect(screen.getByText('Saved on this phone only.')).toBeInTheDocument();
  });

  // Requirement 1
  it('keeps a new trip with 3 people after a reload', () => {
    const { unmount } = render(<App />);
    createTripNamed('Ardennes weekend');
    expect(screen.getByRole('heading', { level: 1, name: 'People' })).toBeInTheDocument();
    addPeople('Sanne', 'Daan', 'Noor');
    expect(peopleNames()).toEqual(['Sanne', 'Daan', 'Noor']);
    unmount();

    render(<App />);
    const list = screen.getByRole('list', { name: 'Your trips' });
    expect(within(list).getByText('Ardennes weekend')).toBeInTheDocument();
    expect(within(list).getByText('No dates yet · 3 people')).toBeInTheDocument();

    fireEvent.click(within(list).getByText('Ardennes weekend'));
    fireEvent.click(screen.getByRole('tab', { name: 'People' }));
    expect(peopleNames()).toEqual(['Sanne', 'Daan', 'Noor']);
  });

  // Requirement 2
  it('saves a new trip with euro as its currency', () => {
    render(<App />);
    createTripNamed('Texel');

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(saved.trips[0]).toMatchObject({ name: 'Texel', currency: 'EUR' });
  });

  it('asks for a name before creating a trip', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Create trip' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Give the trip a name.');
    expect(screen.getByRole('heading', { name: 'No trips yet' })).toBeInTheDocument();
  });

  // Requirement 3
  it('stops at 8 people and says why', () => {
    render(<App />);
    createTripNamed('Big group');
    addPeople('A', 'B', 'C', 'D', 'E', 'F', 'G');
    expect(screen.getByText('7 of 8 people')).toBeInTheDocument();

    addPeople('H');
    expect(peopleNames()).toHaveLength(8);
    expect(screen.getByText('8 of 8 people: a trip can have 8 at most')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Add a person' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
  });

  it('counts people and asks for at least 3', () => {
    render(<App />);
    createTripNamed('Texel');
    expect(screen.getByText('0 of 8 people · add at least 3 to split costs')).toBeInTheDocument();
    addPeople('Sanne', 'Daan');
    expect(screen.getByText('2 of 8 people · add at least 3 to split costs')).toBeInTheDocument();
    addPeople('Noor');
    expect(screen.getByText('3 of 8 people')).toBeInTheDocument();
  });

  // Requirement 4
  it.each([
    ['text that is not JSON', '{not json'],
    ['an unknown version', JSON.stringify({ version: 7, trips: [] })],
    ['a wrongly shaped trip', JSON.stringify({ version: 1, trips: [{ id: 1 }] })],
  ])('starts clean on broken storage: %s', (_label, raw) => {
    localStorage.setItem(STORAGE_KEY, raw);
    render(<App />);

    expect(screen.getByRole('heading', { name: 'No trips yet' })).toBeInTheDocument();
    createTripNamed('Texel');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).trips).toHaveLength(1);
  });

  // Requirement 5
  it('adds people after costs exist', () => {
    save([
      savedTrip(['Sanne', 'Daan', 'Noor'], {
        costs: [
          {
            id: 'c1',
            what: 'Groceries',
            amountCents: 4520,
            paidBy: 'p0',
            joinedBy: ['p0', 'p1', 'p2'],
            date: '2026-06-12',
          },
        ],
      }),
    ]);
    render(<App />);
    fireEvent.click(screen.getByText('Ardennes weekend'));
    fireEvent.click(screen.getByRole('tab', { name: 'People' }));

    addPeople('Ivo');
    expect(peopleNames()).toEqual(['Sanne', 'Daan', 'Noor', 'Ivo']);
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(saved.trips[0].people).toHaveLength(4);
    expect(saved.trips[0].costs).toHaveLength(1);
  });

  it('will not remove someone on a cost, and says why', () => {
    save([
      savedTrip(['Sanne', 'Daan', 'Noor'], {
        costs: [
          {
            id: 'c1',
            what: 'Groceries',
            amountCents: 4520,
            paidBy: 'p0',
            joinedBy: ['p0', 'p2'],
            date: '2026-06-12',
          },
        ],
      }),
    ]);
    render(<App />);
    fireEvent.click(screen.getByText('Ardennes weekend'));
    fireEvent.click(screen.getByRole('tab', { name: 'People' }));

    fireEvent.click(screen.getByRole('button', { name: 'Remove Noor' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Noor can’t be removed yet.');
    expect(screen.getByRole('alert').querySelector('b')).toHaveTextContent(
      /^Noor can’t be removed yet\.$/,
    );
    expect(peopleNames()).toEqual(['Sanne', 'Daan', 'Noor']);

    fireEvent.click(screen.getByRole('button', { name: 'Remove Daan' }));
    expect(peopleNames()).toEqual(['Sanne', 'Noor']);
  });

  it('renames a person', () => {
    save([savedTrip(['Sanne', 'Daan', 'Noor'])]);
    render(<App />);
    fireEvent.click(screen.getByText('Ardennes weekend'));
    fireEvent.click(screen.getByRole('tab', { name: 'People' }));

    fireEvent.click(screen.getByRole('button', { name: 'Rename Daan' }));
    type(screen.getByRole('textbox', { name: 'New name for Daan' }), 'Daniel');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(peopleNames()).toEqual(['Sanne', 'Daniel', 'Noor']);
  });

  // Requirement 6
  it('asks before deleting a trip and says what is lost', () => {
    save([savedTrip(['Sanne', 'Daan', 'Noor'])]);
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'More for Ardennes weekend' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete trip' }));
    const sheet = screen.getByRole('dialog', { name: 'Delete “Ardennes weekend”?' });
    expect(sheet).toHaveTextContent(
      'Its 3 people, plan and costs are removed from this phone. This can’t be undone.',
    );

    fireEvent.click(within(sheet).getByRole('button', { name: 'Keep it' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Ardennes weekend')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'More for Ardennes weekend' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete trip' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete trip' }),
    );
    expect(screen.getByRole('heading', { name: 'No trips yet' })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).trips).toEqual([]);
  });

  it('renames a trip from its menu', () => {
    save([savedTrip([])]);
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'More for Ardennes weekend' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
    const sheet = screen.getByRole('dialog', { name: 'Rename trip' });
    type(within(sheet).getByLabelText('Trip name'), 'Texel');
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Texel')).toBeInTheDocument();
  });

  // Requirement 8
  it('shows each trip total in euro with two decimals', () => {
    save([
      savedTrip(['Sanne', 'Daan', 'Noor'], {
        costs: [
          {
            id: 'c1',
            what: 'Groceries',
            amountCents: 4520,
            paidBy: 'p0',
            joinedBy: ['p0', 'p1'],
            date: '2026-06-12',
          },
          {
            id: 'c2',
            what: 'Fuel',
            amountCents: 3000,
            paidBy: 'p1',
            joinedBy: ['p0', 'p1'],
            date: '2026-06-12',
          },
        ],
      }),
      { ...savedTrip([]), id: 'trip-2', name: 'Texel' },
    ]);
    render(<App />);

    expect(screen.getByText('€75.20')).toBeInTheDocument();
    expect(screen.getByText('2 costs')).toBeInTheDocument();
    expect(screen.getByText('€0.00')).toBeInTheDocument();
    expect(screen.getByText('No costs yet')).toBeInTheDocument();
  });

  it('shows the four tabs inside a trip', () => {
    save([savedTrip(['Sanne', 'Daan', 'Noor'])]);
    render(<App />);
    fireEvent.click(screen.getByText('Ardennes weekend'));

    const tabs = screen.getAllByRole('tab').map((t) => t.textContent);
    expect(tabs).toEqual(['Plan', 'Costs', 'Balances', 'People']);
    expect(screen.getByRole('tab', { name: 'Plan' })).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(screen.getByRole('button', { name: '‹ All trips' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Trips' })).toBeInTheDocument();
  });
});
