import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { App } from '../App';
import { STORAGE_KEY } from '../trips/storage';
import { addPerson, createTrip } from '../trips/trips';
import type { Cost, Payback, Trip } from '../trips/types';

function savedTrip(extra: Partial<Trip> = {}): Trip {
  let trip = createTrip('Ardennes weekend', new Date('2026-06-01T10:00:00Z'), 'trip-1');
  ['Sanne', 'Daan', 'Noor'].forEach((name, i) => {
    const result = addPerson(trip, name, `p${i}`);
    if (!result.ok) throw new Error(result.error);
    trip = result.trip;
  });
  return { ...trip, ...extra };
}

function cost(id: string, amountCents: number, extra: Partial<Cost> = {}): Cost {
  return {
    id,
    what: id,
    amountCents,
    paidBy: 'p0',
    joinedBy: ['p0', 'p1', 'p2'],
    date: '2026-06-12',
    ...extra,
  };
}

/** Saves the trip, opens the page and goes to its Balances tab. */
function openBalances(extra: Partial<Trip> = {}) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, trips: [savedTrip(extra)] }));
  render(<App />);
  fireEvent.click(screen.getByText('Ardennes weekend'));
  fireEvent.click(screen.getByRole('tab', { name: 'Balances' }));
  expect(screen.getByRole('heading', { level: 1, name: 'Balances' })).toBeInTheDocument();
}

function saved(): Trip {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)!).trips[0];
}

function listRows(name: string) {
  return within(screen.getByRole('list', { name }))
    .getAllByRole('listitem')
    .map((li) => li.textContent);
}

const payments = () => listRows('Who pays whom');

describe('Balances screen', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('says there is nothing to settle yet and goes to Costs', () => {
    openBalances();
    expect(screen.getByRole('heading', { name: 'Nothing to settle yet' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Go to costs' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Costs' })).toBeInTheDocument();
  });

  // Requirements 1 and 2
  it('shows who pays whom and each balance, green gets back and red owes', () => {
    openBalances({ costs: [cost('c1', 1000)] });

    expect(payments()).toEqual([
      expect.stringMatching(/Daan→ to Sanne€3\.33Mark as paid/),
      expect.stringMatching(/Noor→ to Sanne€3\.33Mark as paid/),
    ]);
    expect(screen.getByText('2 payments left to settle everyone up')).toBeInTheDocument();

    expect(listRows('Balances')).toEqual([
      expect.stringMatching(/Sanne\+€6\.66gets back/),
      expect.stringMatching(/Daan−€3\.33owes/),
      expect.stringMatching(/Noor−€3\.33owes/),
    ]);
    const balances = screen.getByRole('list', { name: 'Balances' });
    expect(within(balances).getByText('+€6.66')).toHaveClass('amount-gets-back');
    within(balances)
      .getAllByText(/3\.33/)
      .forEach((amount) => expect(amount).toHaveClass('amount-owes'));
  });

  // Requirement 5
  it('marks payments as paid until everyone is square, and undo brings a payment back', () => {
    openBalances({ costs: [cost('c1', 1000)] });

    const [first] = within(screen.getByRole('list', { name: 'Who pays whom' })).getAllByRole(
      'button',
      { name: 'Mark as paid' },
    );
    fireEvent.click(first!);

    expect(screen.getByRole('status')).toHaveTextContent('Marked as paid: Daan → Sanne €3.33');
    expect(payments()).toEqual([expect.stringMatching(/Noor→ to Sanne.*€3\.33/)]);
    expect(screen.getByText('1 payment left to settle everyone up')).toBeInTheDocument();
    expect(listRows('Paybacks made')).toEqual([expect.stringMatching(/PaidDaan→ to Sanne€3\.33/)]);
    expect(saved().paybacks).toMatchObject([{ from: 'p1', to: 'p0', amountCents: 333 }]);

    fireEvent.click(screen.getByRole('button', { name: 'Mark as paid' }));
    expect(screen.getByRole('heading', { name: 'Everyone is square' })).toBeInTheDocument();
    expect(screen.getByText('All 2 payments are marked as paid.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Who pays whom' })).not.toBeInTheDocument();
    expect(listRows('Balances').every((row) => /€0\.00settled/.test(row ?? ''))).toBe(true);
    expect(listRows('Paybacks made')).toHaveLength(2);

    // Undo on the oldest payback (the last in the list) brings its payment back.
    const undos = within(screen.getByRole('list', { name: 'Paybacks made' })).getAllByRole(
      'button',
      { name: 'Undo' },
    );
    fireEvent.click(undos[undos.length - 1]!);
    expect(screen.queryByRole('heading', { name: 'Everyone is square' })).not.toBeInTheDocument();
    expect(payments()).toEqual([expect.stringMatching(/Daan→ to Sanne.*€3\.33/)]);
    expect(saved().paybacks).toMatchObject([{ from: 'p2', to: 'p0' }]);
  });

  it('undoes the payment just marked from the "Marked as paid" line', () => {
    openBalances({ costs: [cost('c1', 1000)] });
    fireEvent.click(screen.getAllByRole('button', { name: 'Mark as paid' })[0]!);
    fireEvent.click(within(screen.getByRole('status')).getByRole('button', { name: 'Undo' }));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(payments()).toHaveLength(2);
    expect(screen.queryByRole('list', { name: 'Paybacks made' })).not.toBeInTheDocument();
    expect(saved().paybacks).toEqual([]);
  });

  it('marks only one payment on a double click', () => {
    openBalances({ costs: [cost('c1', 1000)] });
    // A double click: the second click lands on the next payment, now under the pointer.
    fireEvent.click(screen.getAllByRole('button', { name: 'Mark as paid' })[0]!, { detail: 1 });
    fireEvent.click(screen.getAllByRole('button', { name: 'Mark as paid' })[0]!, { detail: 2 });

    expect(payments()).toHaveLength(1);
    expect(saved().paybacks).toHaveLength(1);
  });

  it('is square with nobody owing when costs cancel out, and shows saved paybacks', () => {
    const payback: Payback = {
      id: 'pb1',
      from: 'p1',
      to: 'p0',
      amountCents: 500,
      date: '2026-12-02',
    };
    openBalances({ costs: [cost('c1', 1000, { joinedBy: ['p0', 'p1'] })], paybacks: [payback] });
    expect(screen.getByRole('heading', { name: 'Everyone is square' })).toBeInTheDocument();
    expect(screen.getByText('The payment is marked as paid.')).toBeInTheDocument();
    expect(listRows('Paybacks made')).toEqual([expect.stringMatching(/€5\.00 · 2 Dec/)]);
  });

  // Requirement 6
  it('works out a new list when a cost is added after everyone is square', () => {
    openBalances({
      costs: [cost('c1', 1000, { joinedBy: ['p0', 'p1'] })],
      paybacks: [{ id: 'pb1', from: 'p1', to: 'p0', amountCents: 500, date: '2026-06-14' }],
    });
    expect(screen.getByRole('heading', { name: 'Everyone is square' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Costs' }));
    fireEvent.click(screen.getByRole('button', { name: /Add cost/ }));
    fireEvent.change(screen.getByLabelText('What'), { target: { value: 'Pizza' } });
    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Noor' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save cost' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Balances' }));

    expect(payments()).toEqual([
      expect.stringMatching(/Sanne→ to Noor.*€10\.00/),
      expect.stringMatching(/Daan→ to Noor.*€10\.00/),
    ]);
    expect(listRows('Paybacks made')).toHaveLength(1);
  });
});
