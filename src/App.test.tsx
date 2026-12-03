import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { STORAGE_KEY } from './trip/storage';

function friendsList() {
  return screen.getByRole('list', { name: /Friends/ });
}

async function addFriends(user: ReturnType<typeof userEvent.setup>, names: string[]) {
  for (const name of names) {
    await user.type(screen.getByLabelText('Add a friend'), name);
    await user.click(screen.getByRole('button', { name: 'Add friend' }));
  }
}

function currentTab() {
  return screen.getByRole('button', { current: 'page' }).textContent;
}

describe('the Trip screen (Done when 1)', () => {
  it('names the trip and adds friends; Start trip only from 3', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New trip');
    await user.type(screen.getByLabelText('Trip name'), 'Ardennes');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ardennes');

    const start = screen.getByRole('button', { name: 'Start trip' });
    await addFriends(user, ['Anna', 'Bram']);
    expect(start).toBeDisabled();
    expect(screen.getByText('Add 1 more friend to start the trip.')).toBeInTheDocument();

    await addFriends(user, ['Cas']);
    expect(within(friendsList()).getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('Friends (3 of 8)')).toBeInTheDocument();
    expect(start).toBeEnabled();
  });

  it('refuses a 9th friend with the agreed message', async () => {
    const user = userEvent.setup();
    render(<App />);
    await addFriends(user, ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Nine']);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'A trip has 3 to 8 friends. Remove someone before adding a new friend.',
    );
    expect(within(friendsList()).getAllByRole('listitem')).toHaveLength(8);
    expect(screen.getByLabelText('Add a friend')).toHaveValue('Nine');
  });

  it('renames and removes a friend', async () => {
    const user = userEvent.setup();
    render(<App />);
    await addFriends(user, ['Anna', 'Bram']);

    await user.click(screen.getByRole('button', { name: 'Rename Anna' }));
    const field = screen.getByLabelText('New name for Anna');
    await user.clear(field);
    await user.type(field, 'Bram');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getAllByText('There is already a friend called Bram.').length).toBeGreaterThan(0);

    await user.clear(field);
    await user.type(field, 'Annie');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(within(friendsList()).getByText('Annie')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove Bram' }));
    expect(within(friendsList()).queryByText('Bram')).not.toBeInTheDocument();
  });

  it('refuses to remove a friend who is in a cost', async () => {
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
          { id: 'd', name: 'Dewi', colour: 3 },
        ],
        costs: [{ id: 'c1', what: 'Dinner', amountCents: 6000, paidBy: 'a', joined: ['a', 'b'] }],
      }),
    );
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Trip' }));
    await user.click(screen.getByRole('button', { name: 'Remove Anna' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      "Anna is in a cost, so they can't be removed. Take them out of that cost first.",
    );
    expect(within(friendsList()).getByText('Anna')).toBeInTheDocument();
  });
});

describe('where the page opens and the tabs (Done when 2)', () => {
  it('opens on Trip the first time, on Costs after Start trip, and the tabs move between screens', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    expect(currentTab()).toBe('Trip');

    await addFriends(user, ['Anna', 'Bram', 'Cas']);
    unmount();
    render(<App />);
    expect(currentTab()).toBe('Trip');

    await user.click(screen.getByRole('button', { name: 'Start trip' }));
    expect(currentTab()).toBe('Costs');
    expect(screen.getByRole('main')).toHaveAccessibleName('Costs');

    await user.click(screen.getByRole('button', { name: 'Settle up' }));
    expect(currentTab()).toBe('Settle up');
    await user.click(screen.getByRole('button', { name: 'Trip' }));
    expect(currentTab()).toBe('Trip');
    expect(screen.queryByRole('button', { name: 'Start trip' })).not.toBeInTheDocument();
  });

  it('opens on Costs once a trip is started', () => {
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
        costs: [],
      }),
    );
    render(<App />);
    expect(currentTab()).toBe('Costs');
  });
});

describe('the "kept on this device only" line (Done when 3)', () => {
  it('shows on Trip and Costs', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByText('Kept on this device only.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Costs' }));
    expect(screen.getByText('Kept on this device only.')).toBeInTheDocument();
  });
});

describe('saving (Done when 4)', () => {
  it('shows the same trip after closing and reopening the page', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await user.type(screen.getByLabelText('Trip name'), 'Ardennes');
    await addFriends(user, ['Anna', 'Bram', 'Cas']);
    await user.click(screen.getByRole('button', { name: 'Start trip' }));
    unmount();

    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ardennes');
    await user.click(screen.getByRole('button', { name: 'Trip' }));
    expect(within(friendsList()).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      expect.stringContaining('Anna'),
      expect.stringContaining('Bram'),
      expect.stringContaining('Cas'),
    ]);
  });

  it('says so when this browser refuses to save', async () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const user = userEvent.setup();
    render(<App />);
    await addFriends(user, ['Anna']);
    expect(screen.getByRole('alert')).toHaveTextContent(
      "This browser didn't save the trip. Changes are lost when the page closes.",
    );
    spy.mockRestore();
  });
});
