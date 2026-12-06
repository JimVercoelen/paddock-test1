import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY, saveTrip } from './storage';
import type { Trip } from './trip';

const trip: Trip = {
  name: 'Weekend in the hills',
  friends: [
    { id: 'f1', name: 'Sam' },
    { id: 'f2', name: 'Lou' },
    { id: 'f3', name: 'Ada' },
  ],
  costs: [],
};

/** Opens the page the way a browser would: a fresh #app and a fresh run of main.ts. */
async function openPage(): Promise<HTMLElement> {
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('./main');
  return document.getElementById('app') as HTMLElement;
}

function type(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

describe('opening the page', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('with no saved trip, shows "Start a trip"', async () => {
    const app = await openPage();
    expect(app.querySelector('h1')?.textContent).toBe('Start a trip');
  });

  it('with a saved trip, shows the trip and a way to its friends', async () => {
    saveTrip(trip);
    const app = await openPage();
    expect(app.querySelector('h1')?.textContent).toBe('Weekend in the hills');
    app.querySelector<HTMLButtonElement>('.link-button')?.click();
    expect(app.querySelector('h1')?.textContent).toBe('Trip and friends');
    app.querySelector<HTMLButtonElement>('.frame-back')?.click();
    expect(app.querySelector('h1')?.textContent).toBe('Weekend in the hills');
  });

  it('a trip started on the page is still there after closing and reopening it', async () => {
    let app = await openPage();
    type(app.querySelector<HTMLInputElement>('input[name="trip-name"]')!, 'Beach weekend');
    const inputs = app.querySelectorAll<HTMLInputElement>('.friend-input');
    ['Sam', 'Lou', 'Ada'].forEach((n, i) => type(inputs[i], n));
    app.querySelector<HTMLButtonElement>('.main-button')?.click();
    expect(app.querySelector('h1')?.textContent).toBe('Beach weekend');
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();

    app = await openPage();
    expect(app.querySelector('h1')?.textContent).toBe('Beach weekend');
    app.querySelector<HTMLButtonElement>('.link-button')?.click();
    const names = [...app.querySelectorAll<HTMLInputElement>('.friend-input')].map((i) => i.value);
    expect(names).toEqual(['Sam', 'Lou', 'Ada']);
  });

  it('adds, changes and removes a cost, saved straight away and still there after reopening', async () => {
    saveTrip(trip);
    let app = await openPage();
    const title = () => app.querySelector('h1')?.textContent;
    const costs = () => [...app.querySelectorAll('.cost-what')].map((e) => e.textContent);
    const total = () => app.querySelector('.total-amount')?.textContent;

    expect(app.querySelector('.empty-card-action')?.textContent).toBe('Add your first cost');
    app.querySelector<HTMLButtonElement>('.main-button')?.click();
    expect(title()).toBe('Add a cost');
    type(app.querySelector<HTMLInputElement>('input[name="cost-what"]')!, 'Groceries');
    type(app.querySelector<HTMLInputElement>('input[name="cost-amount"]')!, '10');
    app.querySelector<HTMLButtonElement>('.main-button')?.click();
    expect(title()).toBe('Weekend in the hills');
    expect(costs()).toEqual(['Groceries']);
    expect(total()).toBe('€10.00');

    app = await openPage();
    expect(costs()).toEqual(['Groceries']);
    app.querySelector<HTMLButtonElement>('.cost-open')?.click();
    expect(title()).toBe('Change a cost');
    type(app.querySelector<HTMLInputElement>('input[name="cost-amount"]')!, '24.50');
    app.querySelector<HTMLButtonElement>('.main-button')?.click();
    expect(total()).toBe('€24.50');

    app = await openPage();
    expect(total()).toBe('€24.50');
    app.querySelector<HTMLButtonElement>('.cost-open')?.click();
    app.querySelector<HTMLButtonElement>('.remove-cost')?.click();
    expect(title()).toBe('Weekend in the hills');
    expect(costs()).toEqual([]);

    app = await openPage();
    expect(total()).toBe('€0.00');
    expect(app.querySelector('.empty-card-action')?.textContent).toBe('Add your first cost');
  });

  it('balances follow every cost and friend change', async () => {
    saveTrip({
      ...trip,
      costs: [{ id: 'c1', what: 'Fuel', amountCents: 4200, paidBy: 'f2', joinedBy: ['f1'] }],
    });
    const app = await openPage();
    const title = () => app.querySelector('h1')?.textContent;
    const payments = () =>
      [...app.querySelectorAll('.payment-row')].map(
        (r) => `${r.querySelector('.payment-who')?.textContent} ${r.querySelector('.payment-amount')?.textContent}`,
      );
    const people = () => [...app.querySelectorAll('.balance-name')].map((e) => e.textContent);
    const seeBalances = () => app.querySelector<HTMLButtonElement>('.total-link')?.click();
    const back = () => app.querySelector<HTMLButtonElement>('.frame-back')?.click();

    seeBalances();
    expect(title()).toBe('Balances');
    expect(payments()).toEqual(['Sam pays Lou €42.00']);
    back();
    expect(title()).toBe('Weekend in the hills');

    // Change the cost: the payment follows.
    app.querySelector<HTMLButtonElement>('.cost-open')?.click();
    type(app.querySelector<HTMLInputElement>('input[name="cost-amount"]')!, '30');
    app.querySelector<HTMLButtonElement>('.main-button')?.click();
    seeBalances();
    expect(payments()).toEqual(['Sam pays Lou €30.00']);
    back();

    // Add a friend: they show up, even.
    app.querySelector<HTMLButtonElement>('.link-button')?.click();
    app.querySelector<HTMLButtonElement>('.add-friend-button')?.click();
    const inputs = app.querySelectorAll<HTMLInputElement>('.friend-input');
    type(inputs[inputs.length - 1], 'Kit');
    app.querySelector<HTMLButtonElement>('.main-button')?.click();
    expect(title()).toBe('Weekend in the hills');
    seeBalances();
    expect(people()).toEqual(['Sam', 'Lou', 'Ada', 'Kit']);
    expect(app.querySelectorAll('.balance-side')[3].textContent).toBe('€0.00even');
    back();

    // Remove the cost: everyone is even.
    app.querySelector<HTMLButtonElement>('.cost-open')?.click();
    app.querySelector<HTMLButtonElement>('.remove-cost')?.click();
    seeBalances();
    expect(app.querySelector('.even-title')?.textContent).toBe('Everyone is even');
    expect(payments()).toEqual([]);
  });

  it('going back from Add a cost keeps nothing', async () => {
    saveTrip(trip);
    const app = await openPage();
    app.querySelector<HTMLButtonElement>('.main-button')?.click();
    type(app.querySelector<HTMLInputElement>('input[name="cost-amount"]')!, '10');
    app.querySelector<HTMLButtonElement>('.frame-back')?.click();
    expect(app.querySelector('h1')?.textContent).toBe('Weekend in the hills');
    expect(app.querySelector('.empty-card')).not.toBeNull();
  });

  it('says so when the browser refuses to save the trip', async () => {
    let app = await openPage();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    type(app.querySelector<HTMLInputElement>('input[name="trip-name"]')!, 'Beach weekend');
    const inputs = app.querySelectorAll<HTMLInputElement>('.friend-input');
    ['Sam', 'Lou', 'Ada'].forEach((n, i) => type(inputs[i], n));
    app.querySelector<HTMLButtonElement>('.main-button')?.click();
    expect(app.querySelector('.field-error')?.textContent).toBe(
      "This browser didn't let the trip be saved on this device.",
    );
  });

  it('keeps the save warning after going back, until a save works again', async () => {
    saveTrip(trip);
    const app = await openPage();
    const warning = () => app.querySelector('.save-warning')?.textContent;
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    app.querySelector<HTMLButtonElement>('.main-button')?.click();
    type(app.querySelector<HTMLInputElement>('input[name="cost-what"]')!, 'Groceries');
    type(app.querySelector<HTMLInputElement>('input[name="cost-amount"]')!, '10');
    app.querySelector<HTMLButtonElement>('.main-button')?.click();
    expect(warning()).toBe("This browser didn't let the trip be saved on this device.");

    app.querySelector<HTMLButtonElement>('.cost-open')?.click();
    app.querySelector<HTMLButtonElement>('.frame-back')?.click();
    expect(warning()).toBe("This browser didn't let the trip be saved on this device.");

    setItem.mockRestore();
    app.querySelector<HTMLButtonElement>('.cost-open')?.click();
    app.querySelector<HTMLButtonElement>('.main-button')?.click();
    expect(warning()).toBeUndefined();
  });
});
