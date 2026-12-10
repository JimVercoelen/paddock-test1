// The whole idea end to end, through the screens: start a trip, note costs, settle up.
// Each screen's own rules are covered by trips.spec.js, costs.spec.js and balances.spec.js.
import { expect, test } from '@playwright/test';

const card = (page) => page.getByRole('region', { name: 'Who owes whom' });
const payments = (page) => card(page).locator('.payment-row');
const costs = (page) => page.locator('.cost-row');
const head = (page) => page.locator('.trip-head p');
const tripRow = (page, name) => page.locator('.trip-row').filter({ hasText: name });
const title = (page, name) => page.getByRole('heading', { level: 1, name });
const toList = (page) => page.getByRole('link', { name: '‹ Trips' }).click();
const openTrip = (page, name) => page.getByRole('link', { name: new RegExp(name) }).click();

const startTrip = async (page, name, names) => {
  await page.getByRole('button', { name: 'Start a trip' }).click();
  const panel = page.getByRole('dialog');
  await panel.getByLabel('Trip name').fill(name);
  for (const [i, person] of names.entries()) {
    if (i >= 3) await panel.getByRole('button', { name: '+ Add someone' }).click();
    await panel.locator(`#person-${i}`).fill(person);
  }
  await panel.getByRole('button', { name: 'Start trip' }).click();
  await expect(title(page, name)).toBeVisible();
};

// Everyone joins unless named in notJoining.
const addCost = async (page, what, amount, payer, notJoining = []) => {
  await page.getByRole('link', { name: 'Add a cost' }).click();
  await page.getByLabel('What was it?').fill(what);
  await page.getByLabel('Amount').fill(amount);
  await page.getByRole('group', { name: 'Who paid?' }).getByRole('button', { name: payer }).click();
  const joined = page.getByRole('group', { name: 'Who joined?' });
  for (const name of notJoining) await joined.getByRole('button', { name }).click();
  await page.getByRole('button', { name: 'Save cost' }).click();
  await expect(costs(page).filter({ hasText: what })).toBeVisible();
};

// A person's row reads: name, what they paid and their share, then where they stand.
const expectPeople = async (page, expected) => {
  const rows = card(page).locator('.balance-row');
  await expect(rows.locator('.row-title')).toHaveText(expected.map(([name]) => name));
  await expect(rows.locator('.row-sub')).toHaveText(expected.map(([, paid, share]) => `Paid ${paid} · share ${share}`));
  await expect(rows.locator('.standing')).toHaveText(expected.map(([, , , standing]) => standing));
};

const weekend = async (page) => {
  await startTrip(page, 'Ardennes', ['Anna', 'Ben', 'Cleo', 'Daan']);
  await addCost(page, 'Cabin', '120', 'Anna');
  await addCost(page, 'Fuel', '60', 'Ben', ['Daan']);
  await addCost(page, 'Dinner', '40', 'Cleo', ['Anna', 'Ben']);
};

const expectWeekend = async (page) => {
  await expect(head(page)).toHaveText('4 people · 3 costs · €220.00 in total');
  await expect(costs(page).locator('.row-title')).toHaveText(['Dinner', 'Fuel', 'Cabin']);
  await expectPeople(page, [
    ['Anna', '€120.00', '€50.00', 'gets back€70.00'],
    ['Ben', '€60.00', '€50.00', 'gets back€10.00'],
    ['Cleo', '€40.00', '€70.00', 'owes€30.00'],
    ['Daan', '€0.00', '€50.00', 'owes€50.00'],
  ]);
  await expect(payments(page)).toHaveText(['Daan pays Anna€50.00', 'Cleo pays Anna€20.00', 'Cleo pays Ben€10.00']);
};

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('a weekend with four people and partly shared costs ends in the right payments', async ({ page }) => {
  await weekend(page);
  await expectWeekend(page);
});

test('€10 split three ways: shares of €3.33, and the payer carries the extra cent', async ({ page }) => {
  await startTrip(page, 'Texel', ['Eva', 'Finn', 'Gus']);
  await addCost(page, 'Snacks', '10', 'Finn');
  await expectPeople(page, [
    ['Eva', '€0.00', '€3.33', 'owes€3.33'],
    ['Finn', '€10.00', '€3.34', 'gets back€6.66'],
    ['Gus', '€0.00', '€3.33', 'owes€3.33'],
  ]);
  await expect(payments(page)).toHaveText(['Eva pays Finn€3.33', 'Gus pays Finn€3.33']);
});

test('changing and removing a cost updates who owes whom, the number of costs and the total', async ({ page }) => {
  await weekend(page);

  await costs(page).filter({ hasText: 'Fuel' }).click();
  await page.getByLabel('Amount').fill('90');
  await page.getByRole('button', { name: 'Save cost' }).click();
  await expect(head(page)).toHaveText('4 people · 3 costs · €250.00 in total');
  await expect(payments(page)).toHaveText(['Daan pays Anna€50.00', 'Cleo pays Ben€30.00', 'Cleo pays Anna€10.00']);
  await toList(page);
  await expect(tripRow(page, 'Ardennes')).toContainText('3 costs · €250.00');
  await openTrip(page, 'Ardennes');

  await costs(page).filter({ hasText: 'Dinner' }).click();
  await page.getByRole('button', { name: 'Remove cost' }).click();
  await expect(head(page)).toHaveText('4 people · 2 costs · €210.00 in total');
  await expect(costs(page).locator('.row-title')).toHaveText(['Fuel', 'Cabin']);
  // Two pairs now cancel out, so two payments are enough for four people.
  await expect(payments(page)).toHaveText(['Cleo pays Anna€60.00', 'Daan pays Ben€30.00']);
  await toList(page);
  await expect(tripRow(page, 'Ardennes')).toContainText('2 costs · €210.00');
});

test('everything is still there after the page is closed and opened again', async ({ context, page }) => {
  await weekend(page);
  await page.close();

  const again = await context.newPage();
  await again.goto('/');
  await expect(tripRow(again, 'Ardennes')).toContainText('4 people · 3 costs · €220.00');
  await openTrip(again, 'Ardennes');
  await expectWeekend(again);
});

test("two trips side by side don't mix", async ({ page }) => {
  await weekend(page);
  await toList(page);
  // One name is in both trips.
  await startTrip(page, 'Texel', ['Anna', 'Eva', 'Finn']);
  await expect(page.getByRole('heading', { name: 'No costs yet' })).toBeVisible();
  await addCost(page, 'Ferry', '30', 'Eva');
  await expect(head(page)).toHaveText('3 people · 1 cost · €30.00 in total');
  await expect(payments(page)).toHaveText(['Anna pays Eva€10.00', 'Finn pays Eva€10.00']);

  await toList(page);
  await expect(tripRow(page, 'Ardennes')).toContainText('4 people · 3 costs · €220.00');
  await expect(tripRow(page, 'Texel')).toContainText('3 people · 1 cost · €30.00');
  await openTrip(page, 'Ardennes');
  await expectWeekend(page);

  await toList(page);
  await page.getByRole('button', { name: 'Remove Texel' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove trip' }).click();
  await expect(page.locator('.trip-row')).toHaveCount(1);
  await openTrip(page, 'Ardennes');
  await expectWeekend(page);
});
