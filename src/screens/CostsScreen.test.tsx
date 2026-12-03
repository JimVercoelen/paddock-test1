import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { STORAGE_KEY, loadTrip } from '../trip/storage';
import type { Cost } from '../trip/model';

function savedTrip(costs: Cost[] = []) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 1,
      name: 'Ardennes',
      currency: 'EUR',
      started: true,
      friends: [
        { id: 'a', name: 'Anna', colour: 0 },
        { id: 'b', name: 'Bram', colour: 1 },
        { id: 'c', name: 'Cas', colour: 2 },
      ],
      costs,
    }),
  );
}

const dinner: Cost = { id: 'c1', what: 'Dinner', amountCents: 6000, paidBy: 'a', joined: ['a', 'b', 'c'] };

function costsList() {
  return screen.getByRole('list', { name: 'Costs' });
}

function chips(group: 'Who paid?' | 'Who joined?') {
  return within(screen.getByRole('group', { name: group }));
}

function pressed(group: 'Who paid?' | 'Who joined?') {
  return chips(group)
    .getAllByRole('button')
    .filter((b) => b.getAttribute('aria-pressed') === 'true')
    .map((b) => b.textContent?.slice(1));
}

describe('the Costs screen', () => {
  it('shows "No costs yet" when empty, and each cost with who paid and each share', () => {
    savedTrip();
    const { unmount } = render(<App />);
    expect(within(costsList()).getByText('No costs yet')).toBeInTheDocument();
    unmount();
    localStorage.clear();

    savedTrip([dinner, { id: 'c2', what: 'Fuel', amountCents: 1000, paidBy: 'b', joined: ['a', 'b'] }]);
    render(<App />);
    const [first, second] = within(costsList()).getAllByRole('listitem');
    expect(first).toHaveTextContent('Dinner');
    expect(first).toHaveTextContent('Paid by Anna · everyone');
    expect(first).toHaveTextContent('€ 60,00');
    expect(first).toHaveTextContent('€ 20,00 each');
    expect(second).toHaveTextContent('Paid by Bram · 2 joined');
    expect(second).toHaveTextContent('€ 5,00 each');
    expect(screen.queryByText('No costs yet')).not.toBeInTheDocument();
  });
});

describe('a cost needs what, amount, payer and who joined (Done when 1)', () => {
  it('shows each problem on its own line and the note on top, then saves once fixed', async () => {
    savedTrip();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Add cost' }));
    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('alert')).toHaveTextContent("This cost can't be saved yet. Check the lines in red.");
    expect(screen.getByLabelText('What was it for?')).toHaveAccessibleDescription('Type what the cost was for.');
    expect(screen.getByLabelText('Amount in euro')).toHaveAccessibleDescription(
      'Type an amount above € 0,00, like 12,50.',
    );
    expect(screen.getByRole('group', { name: 'Who paid?' })).toHaveAccessibleDescription('Pick who paid.');
    expect(screen.getByRole('group', { name: 'Who joined?' })).toHaveAccessibleDescription(
      'Pick at least one person who joined.',
    );

    await user.type(screen.getByLabelText('What was it for?'), 'Dinner');
    await user.type(screen.getByLabelText('Amount in euro'), '0');
    expect(screen.queryByText('Type what the cost was for.')).not.toBeInTheDocument();
    expect(screen.getByText('Type an amount above € 0,00, like 12,50.')).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Amount in euro'));
    await user.type(screen.getByLabelText('Amount in euro'), '60,00');
    await user.click(chips('Who paid?').getByRole('button', { name: /Anna/ }));
    await user.click(screen.getByRole('button', { name: 'Select all' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(within(costsList()).getAllByRole('listitem')).toHaveLength(1);
    expect(costsList()).toHaveTextContent('Dinner');
    expect(costsList()).toHaveTextContent('€ 20,00 each');
  });
});

describe('everyone joined by default (Done when 2)', () => {
  it('picks everyone, nobody as payer, and "Clear all" / "Select all" switch them', async () => {
    savedTrip();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Add cost' }));

    expect(pressed('Who joined?')).toEqual(['Anna', 'Bram', 'Cas']);
    expect(pressed('Who paid?')).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(pressed('Who joined?')).toEqual([]);
    await user.click(chips('Who joined?').getByRole('button', { name: /Bram/ }));
    expect(pressed('Who joined?')).toEqual(['Bram']);
    await user.click(screen.getByRole('button', { name: 'Select all' }));
    expect(pressed('Who joined?')).toEqual(['Anna', 'Bram', 'Cas']);
  });

  it('picks only one payer', async () => {
    savedTrip();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Add cost' }));
    await user.click(chips('Who paid?').getByRole('button', { name: /Anna/ }));
    await user.click(chips('Who paid?').getByRole('button', { name: /Cas/ }));
    expect(pressed('Who paid?')).toEqual(['Cas']);
  });
});

describe('fixing and removing a cost (Done when 3)', () => {
  it('opens a cost filled in when tapped, and saves the fix in its place', async () => {
    savedTrip([dinner]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Fix Dinner' }));

    expect(screen.getByRole('heading', { name: 'Fix cost' })).toBeInTheDocument();
    expect(screen.getByLabelText('What was it for?')).toHaveValue('Dinner');
    expect(screen.getByLabelText('Amount in euro')).toHaveValue('60,00');
    expect(pressed('Who paid?')).toEqual(['Anna']);
    expect(pressed('Who joined?')).toEqual(['Anna', 'Bram', 'Cas']);

    await user.clear(screen.getByLabelText('Amount in euro'));
    await user.type(screen.getByLabelText('Amount in euro'), '10');
    expect(screen.getByText('Split: € 3,33 to € 3,34 each')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(within(costsList()).getAllByRole('listitem')).toHaveLength(1);
    expect(costsList()).toHaveTextContent('€ 10,00');
    expect(costsList()).toHaveTextContent('€ 3,33 to € 3,34 each');
  });

  it('Cancel leaves the cost as it was', async () => {
    savedTrip([dinner]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Fix Dinner' }));
    await user.clear(screen.getByLabelText('What was it for?'));
    await user.type(screen.getByLabelText('What was it for?'), 'Lunch');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(costsList()).toHaveTextContent('Dinner');
    expect(loadTrip()?.costs).toEqual([dinner]);
  });

  it('asks before removing; Keep leaves the cost, Remove takes it off', async () => {
    savedTrip([dinner]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Fix Dinner' }));
    await user.click(screen.getByRole('button', { name: 'Remove cost' }));

    const panel = screen.getByRole('dialog', { name: 'Remove Dinner?' });
    expect(panel).toHaveTextContent("It comes off the list and out of everyone's balance.");
    await user.click(within(panel).getByRole('button', { name: 'Keep' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Fix cost' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove cost' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    expect(within(costsList()).getByText('No costs yet')).toBeInTheDocument();
    expect(loadTrip()?.costs).toEqual([]);
  });

  it('has no Remove on a new cost', async () => {
    savedTrip();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Add cost' }));
    expect(screen.queryByRole('button', { name: 'Remove cost' })).not.toBeInTheDocument();
  });
});

describe('a friend in a cost (Done when 4)', () => {
  it("can't be removed from Trip once a cost is added on Costs", async () => {
    savedTrip();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Add cost' }));
    await user.type(screen.getByLabelText('What was it for?'), 'Fuel');
    await user.type(screen.getByLabelText('Amount in euro'), '30');
    await user.click(chips('Who paid?').getByRole('button', { name: /Bram/ }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await user.click(screen.getByRole('button', { name: 'Trip' }));
    await user.click(screen.getByRole('button', { name: 'Remove Bram' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      "Bram is in a cost, so they can't be removed. Take them out of that cost first.",
    );
    expect(within(screen.getByRole('list', { name: /Friends/ })).getByText('Bram')).toBeInTheDocument();
  });
});

describe('costs are saved in this browser (Done when 5)', () => {
  it('shows the same costs after closing and reopening the page', async () => {
    savedTrip();
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Add cost' }));
    await user.type(screen.getByLabelText('What was it for?'), 'Groceries');
    await user.type(screen.getByLabelText('Amount in euro'), '1.234,56');
    await user.click(chips('Who paid?').getByRole('button', { name: /Cas/ }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    unmount();

    render(<App />);
    expect(costsList()).toHaveTextContent('Groceries');
    expect(costsList()).toHaveTextContent('€ 1.234,56');
    expect(costsList()).toHaveTextContent('€ 411,52 each');
    expect(loadTrip()?.costs).toEqual([
      { id: expect.any(String), what: 'Groceries', amountCents: 123456, paidBy: 'c', joined: ['a', 'b', 'c'] },
    ]);
  });
});
