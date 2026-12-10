import { expect, test } from '@playwright/test';

const card = (page) => page.getByRole('region', { name: 'Who owes whom' });
const people = (page) => card(page).locator('.balance-row');
const payments = (page) => card(page).locator('.payment-row');
const nothingOwed = (page) => card(page).getByRole('heading', { name: 'Nothing is owed' });
const paid = (page) => page.getByRole('group', { name: 'Who paid?' });
const joined = (page) => page.getByRole('group', { name: 'Who joined?' });
const save = (page) => page.getByRole('button', { name: 'Save cost' }).click();

const addCost = async (page, what, amount, payer, notJoining = []) => {
  await page.getByRole('link', { name: 'Add a cost' }).click();
  await page.getByLabel('What was it?').fill(what);
  await page.getByLabel('Amount').fill(amount);
  await paid(page).getByRole('button', { name: payer }).click();
  for (const name of notJoining) await joined(page).getByRole('button', { name }).click();
  await save(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Ardennes' })).toBeVisible();
};

// A person's row reads: name, what they paid and their share, then where they stand.
const expectPerson = async (page, name, paidAndShare, label, amount) => {
  const row = people(page).filter({ has: page.locator('.row-title', { hasText: name }) });
  await expect(row.locator('.row-sub')).toHaveText(paidAndShare);
  await expect(row.locator('.standing-label')).toHaveText(label);
  await expect(row.locator('.amount')).toHaveText(amount);
};

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a trip' }).click();
  const panel = page.getByRole('dialog');
  await panel.getByLabel('Trip name').fill('Ardennes');
  for (const [i, name] of ['Anna', 'Ben', 'Cleo'].entries()) await panel.locator(`#person-${i}`).fill(name);
  await panel.getByRole('button', { name: 'Start trip' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ardennes' })).toBeVisible();
});

test('a trip without costs says nothing is owed', async ({ page }) => {
  await expect(nothingOwed(page)).toBeVisible();
  await expect(people(page)).toHaveCount(0);
  await expect(payments(page)).toHaveCount(0);
});

test('shows per person what they paid, their share, what they get back or owe, and the payments', async ({ page }) => {
  await addCost(page, 'Cabin', '90', 'Anna');
  await addCost(page, 'Fuel', '30', 'Ben', ['Anna']);

  await expectPerson(page, 'Anna', 'Paid €90.00 · share €30.00', 'gets back', '€60.00');
  await expectPerson(page, 'Ben', 'Paid €30.00 · share €45.00', 'owes', '€15.00');
  await expectPerson(page, 'Cleo', 'Paid €0.00 · share €45.00', 'owes', '€45.00');
  await expect(card(page).getByRole('heading', { name: 'To settle up: 2 payments' })).toBeVisible();
  await expect(payments(page)).toHaveText(['Cleo pays Anna€45.00', 'Ben pays Anna€15.00']);

  // Green for money coming back, rust for money owed.
  await expect(people(page).nth(0).locator('.amount')).toHaveCSS('color', 'rgb(15, 111, 99)');
  await expect(people(page).nth(1).locator('.amount')).toHaveCSS('color', 'rgb(168, 70, 31)');
});

test('€10 split three ways leaves the extra cent with the payer', async ({ page }) => {
  await addCost(page, 'Snacks', '10', 'Anna');
  await expectPerson(page, 'Anna', 'Paid €10.00 · share €3.34', 'gets back', '€6.66');
  await expectPerson(page, 'Ben', 'Paid €0.00 · share €3.33', 'owes', '€3.33');
  await expectPerson(page, 'Cleo', 'Paid €0.00 · share €3.33', 'owes', '€3.33');
});

test('someone who is even is in no payment', async ({ page }) => {
  await addCost(page, 'Taxi', '20', 'Anna', ['Cleo']);
  await expectPerson(page, 'Cleo', 'Paid €0.00 · share €0.00', 'even', '€0.00');
  await expect(payments(page)).toHaveText(['Ben pays Anna€10.00']);
});

test('says nothing is owed when everyone is even', async ({ page }) => {
  await addCost(page, 'Own lunch', '8', 'Anna', ['Ben', 'Cleo']);
  await expect(nothingOwed(page)).toBeVisible();
  await expect(people(page)).toHaveCount(3);
  await expect(payments(page)).toHaveCount(0);
});

test('follows right away when a cost is added, changed or removed', async ({ page }) => {
  await addCost(page, 'Cabin', '90', 'Anna');
  await expect(payments(page)).toHaveText(['Ben pays Anna€30.00', 'Cleo pays Anna€30.00']);

  await page.locator('.cost-row').click();
  await page.getByLabel('Amount').fill('60');
  await paid(page).getByRole('button', { name: 'Ben' }).click();
  await save(page);
  await expect(payments(page)).toHaveText(['Anna pays Ben€20.00', 'Cleo pays Ben€20.00']);

  await page.locator('.cost-row').click();
  await page.getByRole('button', { name: 'Remove cost' }).click();
  await expect(nothingOwed(page)).toBeVisible();
  await expect(payments(page)).toHaveCount(0);
});

test('follows right away when a person is added, renamed or removed', async ({ page }) => {
  await addCost(page, 'Cabin', '90', 'Anna');

  await page.getByRole('button', { name: '+ Add someone' }).click();
  await page.getByRole('dialog').getByLabel('Name').fill('Daan');
  await page.getByRole('dialog').getByRole('button', { name: 'Add' }).click();
  await expect(people(page)).toHaveCount(4);
  await expectPerson(page, 'Daan', 'Paid €0.00 · share €0.00', 'even', '€0.00');

  await page.getByRole('button', { name: 'Ben', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Name').fill('Bram');
  await page.getByRole('dialog').getByRole('button', { name: 'Save name' }).click();
  await expect(payments(page)).toHaveText(['Bram pays Anna€30.00', 'Cleo pays Anna€30.00']);

  await page.getByRole('button', { name: 'Daan', exact: true }).click();
  await page.getByRole('button', { name: 'Remove Daan' }).click();
  await expect(people(page)).toHaveCount(3);
});

test('sits beside people and costs on a computer, and below them on a phone', async ({ page }) => {
  const box = (name) => page.getByRole('region', { name, exact: true }).boundingBox();

  await page.setViewportSize({ width: 1200, height: 900 });
  const [peopleBox, costsBox, owes] = [await box('People'), await box('Costs'), await box('Who owes whom')];
  expect(owes.x).toBeGreaterThanOrEqual(peopleBox.x + peopleBox.width);
  expect(owes.x).toBeGreaterThanOrEqual(costsBox.x + costsBox.width);

  await page.setViewportSize({ width: 390, height: 844 });
  const [costs, below] = [await box('Costs'), await box('Who owes whom')];
  expect(below.y).toBeGreaterThanOrEqual(costs.y + costs.height);
});
