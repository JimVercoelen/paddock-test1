import { expect } from '@playwright/test';

export const FRIENDS = ['Sam', 'Noor', 'Lotte', 'Daan'];
export const TRIP = { name: 'Ardennes weekend', start: '2026-12-11', end: '2026-12-13', people: FRIENDS };

// A screenshot after a step, into SHOTS_DIR when set, else the test's own output folder.
export const shot = async (page, testInfo, name) => {
  const file = `${name}.png`;
  const path = process.env.SHOTS_DIR ? `${process.env.SHOTS_DIR}/${file}` : testInfo.outputPath(file);
  await page.screenshot({ path, fullPage: true });
};

export const person = (page, number) => page.getByRole('textbox', { name: `Person ${number}`, exact: true });

export const fillTrip = async (page, { name, start, end, people }) => {
  await page.getByLabel('Trip name').fill(name);
  await page.getByLabel('From').fill(start);
  await page.getByLabel('Until').fill(end);
  for (const [index, friend] of people.entries()) {
    if (!(await person(page, index + 1).count())) await page.getByRole('button', { name: 'Add a person' }).click();
    await person(page, index + 1).fill(friend);
  }
  // Leaving the last field shows the dates the page's own way again.
  await page.locator('h1').click();
};

// Opens the page with nothing kept and saves a trip.
export const startTrip = async (page, trip = TRIP) => {
  await page.goto('/');
  await fillTrip(page, trip);
  await page.getByRole('button', { name: 'Start trip' }).click();
  await expect(page.getByRole('heading', { level: 1, name: trip.name })).toBeVisible();
};

export const heading = (page, name) => page.getByRole('heading', { level: 1, name, exact: true });
export const button = (page, name) => page.getByRole('button', { name, exact: true });
export const balanceRows = (page) => page.getByRole('list', { name: 'Balances' }).getByRole('listitem');
export const paymentRows = (page) => page.getByRole('list', { name: 'To settle up' }).getByRole('listitem');

export const names = (page) => page.getByRole('list', { name: 'People' }).getByRole('listitem');

export const costRows = (page) => page.getByRole('list', { name: 'Costs' }).getByRole('listitem');
export const payer = (page, name) => page.getByRole('group', { name: 'Who paid?' }).getByRole('radio', { name, exact: true });
export const joiner = (page, name) => page.getByRole('group', { name: /^Who joined\?/ }).getByRole('checkbox', { name, exact: true });

// Fills the open cost form. `without` takes people out of the cost.
export const fillCost = async (page, { what, amount, paidBy, without = [] }) => {
  if (what !== undefined) await page.getByLabel('What was it?').fill(what);
  if (amount !== undefined) await page.getByLabel('Amount').fill(amount);
  if (paidBy) await payer(page, paidBy).check();
  for (const friend of without) await joiner(page, friend).uncheck();
};

export const addCost = async (page, cost) => {
  await page.getByRole('button', { name: 'Add a cost', exact: true }).click();
  await fillCost(page, cost);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(costRows(page).filter({ hasText: cost.what })).toHaveCount(1);
};
