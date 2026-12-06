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
});
