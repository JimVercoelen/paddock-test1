import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { App } from '../App';
import { STORAGE_KEY } from '../trips/storage';
import { addPerson, createTrip } from '../trips/trips';
import type { PlanItem, Trip } from '../trips/types';

function type(input: HTMLElement, text: string) {
  fireEvent.change(input, { target: { value: text } });
}

function savedTrip(extra: Partial<Trip> = {}): Trip {
  let trip = createTrip('Ardennes weekend', new Date('2026-06-01T10:00:00Z'), 'trip-1');
  ['Sanne', 'Daan', 'Noor'].forEach((name, i) => {
    const result = addPerson(trip, name, `p${i}`);
    if (!result.ok) throw new Error(result.error);
    trip = result.trip;
  });
  return { ...trip, ...extra };
}

function item(id: string, title: string, day: string | null, kind: PlanItem['kind'] = 'place') {
  return { id, kind, title, day, note: '' };
}

/** Saves the trip, opens the page and lands on its Plan tab. */
function openPlan(extra: Partial<Trip> = {}) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, trips: [savedTrip(extra)] }));
  const view = render(<App />);
  fireEvent.click(screen.getByText('Ardennes weekend'));
  expect(screen.getByRole('heading', { level: 1, name: 'Plan' })).toBeInTheDocument();
  return view;
}

function saved(): Trip {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)!).trips[0];
}

/** Each day's heading with the titles listed under it, in page order. */
function plan() {
  return screen
    .queryAllByRole('list')
    .filter((list) => list.closest('section')?.querySelector('h2.section-title'))
    .map((list) => [
      list.closest('section')!.querySelector('h2')!.textContent,
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.querySelector('.row-title')?.textContent),
    ]);
}

function addItem(
  title: string,
  opts: { kind?: 'Place' | 'Activity'; day?: string; note?: string },
) {
  // The empty plan's button, or the + Add button once there are items.
  fireEvent.click(screen.getByRole('button', { name: 'Add place or activity' }));
  const sheet = screen.getByRole('dialog', { name: 'Add to the plan' });
  if (opts.kind) fireEvent.click(within(sheet).getByRole('radio', { name: opts.kind }));
  type(within(sheet).getByLabelText('What'), title);
  if (opts.day) fireEvent.click(within(sheet).getByRole('radio', { name: opts.day }));
  if (opts.note) type(within(sheet).getByLabelText(/Note/), opts.note);
  fireEvent.click(within(sheet).getByRole('button', { name: 'Add to plan' }));
}

function openMenu(title: string, action: 'Edit' | 'Delete') {
  fireEvent.click(screen.getByRole('button', { name: `More for ${title}` }));
  fireEvent.click(screen.getByRole('menuitem', { name: action }));
}

describe('Plan screen', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows the empty plan with the dates to fill in', () => {
    openPlan();

    expect(screen.getByRole('heading', { name: 'Nothing planned yet' })).toBeInTheDocument();
    expect(screen.getByLabelText('From')).toHaveValue('');
    expect(screen.getByLabelText('To')).toHaveValue('');
  });

  // Requirement 1
  it('saves the dates as they are picked and then shows them on the Dates card', () => {
    openPlan();
    type(screen.getByLabelText('From'), '2026-06-12');
    expect(saved().startDate).toBe('2026-06-12');
    expect(saved().endDate).toBeNull();

    type(screen.getByLabelText('To'), '2026-06-14');
    expect(saved()).toMatchObject({ startDate: '2026-06-12', endDate: '2026-06-14' });
    expect(screen.getByText('Fri 12 Jun – Sun 14 Jun 2026')).toBeInTheDocument();
    expect(screen.getByText('Ardennes weekend · 12–14 Jun 2026')).toBeInTheDocument();
  });

  // Requirement 1
  it('refuses an end date before the start and does not save it', () => {
    openPlan();
    type(screen.getByLabelText('From'), '2026-06-14');
    type(screen.getByLabelText('To'), '2026-06-12');

    expect(screen.getByRole('alert')).toHaveTextContent('The trip can’t end before it starts.');
    expect(screen.getByLabelText('To')).toHaveAttribute('aria-invalid', 'true');
    expect(saved()).toMatchObject({ startDate: '2026-06-14', endDate: null });

    type(screen.getByLabelText('To'), '2026-06-15');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(saved().endDate).toBe('2026-06-15');
  });

  // Requirement 1
  it('changes the dates in a sheet and refuses an end before the start there too', () => {
    openPlan({ startDate: '2026-06-12', endDate: '2026-06-14' });
    fireEvent.click(screen.getByRole('button', { name: 'Change dates' }));
    const sheet = screen.getByRole('dialog', { name: 'Trip dates' });

    type(within(sheet).getByLabelText('To'), '2026-06-10');
    expect(within(sheet).getByRole('alert')).toHaveTextContent(
      'The trip can’t end before it starts.',
    );
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('dialog', { name: 'Trip dates' })).toBeInTheDocument();
    expect(saved().endDate).toBe('2026-06-14');

    type(within(sheet).getByLabelText('To'), '2026-06-15');
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Fri 12 Jun – Mon 15 Jun 2026')).toBeInTheDocument();
    expect(saved().endDate).toBe('2026-06-15');
  });

  // Requirements 2 and 3
  it('adds places and activities and lists them by day with "No day yet" last', () => {
    openPlan({ startDate: '2026-06-12', endDate: '2026-06-14' });

    addItem('Cabin in Durbuy', { day: 'Fri 12', note: 'Check-in from 16:00' });
    addItem('Pick up groceries', { kind: 'Activity' });
    addItem('Kayak the Ourthe', { kind: 'Activity', day: 'Sat 13' });
    addItem('Château de La Roche', { day: 'Sat 13' });

    expect(plan()).toEqual([
      ['Fri 12 Jun', ['Cabin in Durbuy']],
      ['Sat 13 Jun', ['Kayak the Ourthe', 'Château de La Roche']],
      ['No day yet', ['Pick up groceries']],
    ]);
    expect(screen.getByText('Check-in from 16:00')).toBeInTheDocument();
    expect(saved().planItems).toHaveLength(4);
    expect(saved().planItems[1]).toMatchObject({
      kind: 'activity',
      title: 'Pick up groceries',
      day: null,
    });
  });

  it('offers only "No day" before the trip has dates', () => {
    openPlan();
    fireEvent.click(screen.getByRole('button', { name: 'Add place or activity' }));
    const sheet = screen.getByRole('dialog', { name: 'Add to the plan' });

    const days = within(sheet).getByRole('group', { name: /^Day/ });
    expect(within(days).getAllByRole('radio')).toHaveLength(1);
    expect(within(sheet).getByRole('radio', { name: 'No day' })).toBeChecked();
    expect(within(sheet).getByText('Set the trip dates to pick a day.')).toBeInTheDocument();
  });

  it('asks for a title before adding', () => {
    openPlan();
    fireEvent.click(screen.getByRole('button', { name: 'Add place or activity' }));
    const sheet = screen.getByRole('dialog', { name: 'Add to the plan' });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Add to plan' }));

    expect(within(sheet).getByRole('alert')).toHaveTextContent('Say what it is first.');
    expect(saved().planItems).toEqual([]);
  });

  // Requirement 2
  it('edits an item, also moving it to another day', () => {
    openPlan({
      startDate: '2026-06-12',
      endDate: '2026-06-14',
      planItems: [item('i1', 'Cabin', '2026-06-12'), item('i2', 'Kayak', '2026-06-13', 'activity')],
    });
    openMenu('Kayak', 'Edit');
    const sheet = screen.getByRole('dialog', { name: 'Edit plan item' });
    expect(within(sheet).getByLabelText('What')).toHaveValue('Kayak');
    expect(within(sheet).getByRole('radio', { name: 'Activity' })).toBeChecked();
    expect(within(sheet).getByRole('radio', { name: 'Sat 13' })).toBeChecked();

    type(within(sheet).getByLabelText('What'), 'Kayak the Ourthe');
    fireEvent.click(within(sheet).getByRole('radio', { name: 'No day' }));
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(plan()).toEqual([
      ['Fri 12 Jun', ['Cabin']],
      ['No day yet', ['Kayak the Ourthe']],
    ]);
    expect(saved().planItems[1]).toMatchObject({ id: 'i2', title: 'Kayak the Ourthe', day: null });
  });

  it('keeps an item’s own day pickable after the trip dates moved away from it', () => {
    openPlan({
      startDate: '2026-07-01',
      endDate: '2026-07-02',
      planItems: [item('i1', 'Cabin', '2026-06-12')],
    });
    openMenu('Cabin', 'Edit');
    const sheet = screen.getByRole('dialog', { name: 'Edit plan item' });

    expect(within(sheet).getByRole('radio', { name: 'Fri 12' })).toBeChecked();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save' }));
    expect(saved().planItems[0]?.day).toBe('2026-06-12');
  });

  // Requirement 2
  it('asks before deleting an item', () => {
    openPlan({ planItems: [item('i1', 'Cabin', null), item('i2', 'Kayak', null)] });

    openMenu('Cabin', 'Delete');
    const sheet = screen.getByRole('dialog', { name: 'Delete “Cabin”?' });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Keep it' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(saved().planItems).toHaveLength(2);

    openMenu('Cabin', 'Delete');
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    expect(plan()).toEqual([['No day yet', ['Kayak']]]);
    expect(saved().planItems.map((i) => i.id)).toEqual(['i2']);
  });

  it('shows the empty plan again after the last item is deleted', () => {
    openPlan({ planItems: [item('i1', 'Cabin', null)] });
    openMenu('Cabin', 'Delete');
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));

    expect(screen.getByRole('heading', { name: 'Nothing planned yet' })).toBeInTheDocument();
  });

  it('keeps the plan after a reload', () => {
    const { unmount } = openPlan({ startDate: '2026-06-12', endDate: '2026-06-14' });
    addItem('Cabin in Durbuy', { day: 'Fri 12' });
    unmount();

    render(<App />);
    fireEvent.click(screen.getByText('Ardennes weekend'));
    expect(plan()).toEqual([['Fri 12 Jun', ['Cabin in Durbuy']]]);
  });
});
