import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { STORAGE_KEY } from '../trip/storage';
import type { Cost, Friend } from '../trip/model';

const four: Friend[] = [
  { id: 'a', name: 'Anna', colour: 0 },
  { id: 'b', name: 'Ben', colour: 1 },
  { id: 'c', name: 'Cas', colour: 2 },
  { id: 'd', name: 'Dewi', colour: 3 },
];

/** The worked example trip from TRIP-5: Dewi, Cas and Ben each pay Anna. */
const exampleCosts: Cost[] = [
  { id: 'c1', what: 'Cabin', amountCents: 40000, paidBy: 'a', joined: ['a', 'b', 'c', 'd'] },
  { id: 'c2', what: 'Dinner', amountCents: 9000, paidBy: 'b', joined: ['a', 'b', 'c'] },
  { id: 'c3', what: 'Boat', amountCents: 6000, paidBy: 'c', joined: ['b', 'c', 'd'] },
];

function savedTrip(costs: Cost[], friends: Friend[] = four) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: 1, name: 'Ardennes', currency: 'EUR', started: true, friends, costs }),
  );
}

async function openSettleUp() {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: 'Settle up' }));
}

const paymentsList = () => screen.getByRole('list', { name: 'Who pays whom' });
const balancesList = () => screen.getByRole('list', { name: 'Balances' });

function payment(li: HTMLElement) {
  return [
    li.querySelector('.row-name')?.textContent,
    li.querySelector('.pay-sub')?.textContent,
    li.querySelector('.pay-amount')?.textContent,
  ].join(' ');
}

function balance(li: HTMLElement) {
  return [
    li.querySelector('.row-name')?.textContent,
    li.querySelector('.balance-label')?.textContent,
    li.querySelector('.balance-amount')?.textContent ?? '',
  ]
    .join(' ')
    .trim();
}

describe('who pays whom, above the balances (Done when 1)', () => {
  it('shows the example trip’s payments: who, to whom and how much, biggest first', async () => {
    savedTrip(exampleCosts);
    await openSettleUp();

    expect(within(paymentsList()).getAllByRole('listitem').map(payment)).toEqual([
      'Dewi pays Anna € 120,00',
      'Cas pays Anna € 90,00',
      'Ben pays Anna € 60,00',
    ]);
  });

  it('puts the payments before the balances on the screen', async () => {
    savedTrip(exampleCosts);
    await openSettleUp();

    const order = paymentsList().compareDocumentPosition(balancesList());
    expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const headings = screen.getAllByRole('heading').map((h) => h.textContent);
    expect(headings.indexOf('Who pays whom')).toBeLessThan(headings.indexOf('Balances'));
  });

  it('shows amounts over a thousand as "€ 1.234,56"', async () => {
    savedTrip([{ id: 'c1', what: 'Villa', amountCents: 246912, paidBy: 'a', joined: ['a', 'b'] }]);
    await openSettleUp();

    expect(within(paymentsList()).getAllByRole('listitem').map(payment)).toEqual(['Ben pays Anna € 1.234,56']);
  });
});

describe('each balance says "Gets back" or "Owes" (Done when 2)', () => {
  it('shows each friend in trip order with "Gets back" or "Owes" and the amount', async () => {
    savedTrip(exampleCosts);
    await openSettleUp();

    expect(within(balancesList()).getAllByRole('listitem').map(balance)).toEqual([
      'Anna Gets back € 270,00',
      'Ben Owes € 60,00',
      'Cas Owes € 90,00',
      'Dewi Owes € 120,00',
    ]);
  });

  it('shows "Even" without an amount for a friend in no costs', async () => {
    savedTrip([{ id: 'c1', what: 'Fuel', amountCents: 2000, paidBy: 'a', joined: ['a', 'b'] }], four.slice(0, 3));
    await openSettleUp();

    const rows = within(balancesList()).getAllByRole('listitem');
    expect(rows.map(balance)).toEqual(['Anna Gets back € 10,00', 'Ben Owes € 10,00', 'Cas Even']);
    expect(rows[2].querySelector('.balance-amount')).toBeNull();
  });

  it('keeps uneven cents adding up: € 10,00 among three', async () => {
    savedTrip([{ id: 'c1', what: 'Coffee', amountCents: 1000, paidBy: 'c', joined: ['a', 'b', 'c'] }], four.slice(0, 3));
    await openSettleUp();

    expect(within(balancesList()).getAllByRole('listitem').map(balance)).toEqual([
      'Anna Owes € 3,34',
      'Ben Owes € 3,33',
      'Cas Gets back € 6,67',
    ]);
    expect(within(paymentsList()).getAllByRole('listitem').map(payment)).toEqual([
      'Anna pays Cas € 3,34',
      'Ben pays Cas € 3,33',
    ]);
  });
});

describe('"Everyone is even" when nothing is owed (Done when 3)', () => {
  it('shows "Everyone is even" and no payments when there are no costs', async () => {
    savedTrip([]);
    await openSettleUp();

    const rows = within(paymentsList()).getAllByRole('listitem');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent('Everyone is even');
    expect(within(balancesList()).getAllByRole('listitem').map(balance)).toEqual([
      'Anna Even',
      'Ben Even',
      'Cas Even',
      'Dewi Even',
    ]);
  });

  it('shows "Everyone is even" when costs cancel out', async () => {
    savedTrip([
      { id: 'c1', what: 'Lunch', amountCents: 1500, paidBy: 'a', joined: ['b'] },
      { id: 'c2', what: 'Taxi', amountCents: 1500, paidBy: 'b', joined: ['a'] },
    ]);
    await openSettleUp();

    expect(within(paymentsList()).getByText('Everyone is even')).toBeInTheDocument();
    expect(paymentsList().querySelector('.pay-row')).toBeNull();
  });
});

describe('before there are friends', () => {
  it('points to the Trip tab instead of empty lists', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Settle up' }));

    expect(screen.getByText('Add friends on the Trip tab before settling up.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Who pays whom' })).not.toBeInTheDocument();
  });
});

describe('Settle up follows the costs', () => {
  it('updates after a cost is added on Costs', async () => {
    savedTrip([], four.slice(0, 3));
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Settle up' }));
    expect(within(paymentsList()).getByText('Everyone is even')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Costs' }));
    await user.click(screen.getByRole('button', { name: 'Add cost' }));
    await user.type(screen.getByLabelText('What was it for?'), 'Fuel');
    await user.type(screen.getByLabelText('Amount in euro'), '30');
    await user.click(within(screen.getByRole('group', { name: 'Who paid?' })).getByRole('button', { name: /Anna/ }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await user.click(screen.getByRole('button', { name: 'Settle up' }));
    expect(within(paymentsList()).getAllByRole('listitem').map(payment)).toEqual([
      'Ben pays Anna € 10,00',
      'Cas pays Anna € 10,00',
    ]);
  });
});
