import { expect, test } from '@playwright/test';

// A whole weekend through the screens, from a new trip to settle up.
// The single rules (messages, limits, rounding) are covered by the other specs.

const heading = (page, name) => page.getByRole('heading', { level: 1, name });
const paidBy = (page) => page.getByRole('radiogroup', { name: 'Who paid?' });
const joined = (page) => page.getByRole('group', { name: 'Who joined?' });
const costs = (page) => page.getByRole('region', { name: 'Costs' });
const people = (page) => page.getByRole('region', { name: 'People' });
const payments = (page) => page.getByRole('region', { name: 'Who pays whom' });
const balances = (page) => page.getByRole('region', { name: 'Balances' });
const cost = (page, what) => costs(page).getByRole('link', { name: new RegExp(what) });
const total = (page) => costs(page).getByRole('listitem').filter({ hasText: 'Total' });

// The chips hide their input, so a click goes to the visible name.
const pick = (group, name) => group.getByText(name, { exact: true }).click();

const startTrip = async (page, tripName, names) => {
  await page.getByRole('button', { name: 'Start a trip' }).click();
  await page.getByLabel('Trip name').fill(tripName);
  for (const [i, name] of names.entries()) {
    if (i >= 3) await page.getByRole('button', { name: '+ Add person' }).click();
    await page.getByRole('textbox', { name: 'Name', exact: true }).nth(i).fill(name);
  }
  await page.getByRole('button', { name: 'Start trip' }).click();
  await expect(heading(page, tripName)).toBeVisible();
};

const addCost = async (page, tripName, what, amount, payer, absent = []) => {
  await page.getByRole('button', { name: 'Add a cost' }).click();
  await page.getByLabel('What was it?').fill(what);
  await page.getByLabel('Amount').fill(amount);
  await pick(paidBy(page), payer);
  for (const name of absent) await pick(joined(page), name);
  await page.getByRole('button', { name: 'Save cost' }).click();
  await expect(heading(page, tripName)).toBeVisible();
};

const openTrip = async (page, tripName) => {
  await page.getByRole('link', { name: 'Trips' }).click();
  await page.getByRole('link', { name: new RegExp(tripName) }).click();
  await expect(heading(page, tripName)).toBeVisible();
};

const expectSettle = async (page, tripName, expectedPayments, expectedBalances) => {
  await page.getByRole('button', { name: 'Settle up' }).click();
  await expect(heading(page, 'Settle up')).toBeVisible();
  await expect(payments(page).getByRole('listitem')).toHaveText(expectedPayments);
  await expect(balances(page).getByRole('listitem')).toHaveText(expectedBalances);
  await page.getByRole('link', { name: new RegExp(tripName) }).click();
  await expect(heading(page, tripName)).toBeVisible();
};

// 4 friends. Cabin 240 for everyone, groceries 48 without Dina, boat 50 for Cas and Dina.
// Anna 48 - 60 - 16 = -28, Ben 240 - 60 - 16 = +164, Cas 50 - 60 - 16 - 25 = -51, Dina -60 - 25 = -85.
const expectTexel = async (page) => {
  await expect(costs(page).getByRole('link')).toHaveCount(3);
  await expect(cost(page, 'Cabin')).toContainText('Ben paid · everyone joined');
  await expect(cost(page, 'Groceries')).toContainText('€48,00');
  await expect(cost(page, 'Boat')).toContainText('€50,00');
  await expect(total(page)).toContainText('€338,00');
  await expectSettle(
    page,
    'Texel',
    [/Dina pays Ben.*€85,00/, /Cas pays Ben.*€51,00/, /Anna pays Ben.*€28,00/],
    [/Anna.*owes.*−€28,00/, /Ben.*gets back.*\+€164,00/, /Cas.*owes.*−€51,00/, /Dina.*owes.*−€85,00/],
  );
};

// 3 other friends, 10 for everyone: the 2 cents that don't divide stay with the payer.
const expectAmeland = async (page) => {
  await expect(people(page).getByRole('listitem').filter({ hasText: /Eva|Finn|Gus/ })).toHaveCount(3);
  for (const name of ['Anna', 'Ben', 'Cas', 'Dina']) {
    await expect(people(page).getByText(name, { exact: true })).toHaveCount(0);
  }
  await expect(costs(page).getByRole('link')).toHaveCount(1);
  await expect(total(page)).toContainText('€10,00');
  await expectSettle(
    page,
    'Ameland',
    [/Finn pays Eva.*€3,33/, /Gus pays Eva.*€3,33/],
    [/Eva.*gets back.*\+€6,66/, /Finn.*owes.*−€3,33/, /Gus.*owes.*−€3,33/],
  );
};

const weekend = async (page) => {
  await page.goto('/');
  await startTrip(page, 'Texel', ['Anna', 'Ben', 'Cas', 'Dina']);
  await addCost(page, 'Texel', 'Cabin', '240', 'Ben');
  await addCost(page, 'Texel', 'Groceries', '45', 'Anna', ['Dina']);
  await addCost(page, 'Texel', 'Boat', '50', 'Cas', ['Anna', 'Ben']);
  await addCost(page, 'Texel', 'Ice cream', '12', 'Dina', ['Dina']);

  await cost(page, 'Groceries').click();
  await page.getByLabel('Amount').fill('48');
  await page.getByRole('button', { name: 'Save cost' }).click();

  await cost(page, 'Ice cream').click();
  await page.getByRole('button', { name: 'Remove this cost' }).click();
  await page.getByRole('button', { name: 'Remove cost', exact: true }).click();
  await expect(heading(page, 'Texel')).toBeVisible();
};

const secondTrip = async (page) => {
  await page.getByRole('link', { name: 'Trips' }).click();
  await startTrip(page, 'Ameland', ['Eva', 'Finn', 'Gus']);
  await addCost(page, 'Ameland', 'Bikes', '10', 'Eva');
};

test('a weekend with costs added, changed and removed settles up right', async ({ page }) => {
  await weekend(page);
  await expectTexel(page);
});

test('a second trip keeps its own people and costs', async ({ page }) => {
  await weekend(page);
  await secondTrip(page);
  await expectAmeland(page);
  await openTrip(page, 'Texel');
  await expectTexel(page);
});

test('both trips are still there after a reload', async ({ page }) => {
  await weekend(page);
  await secondTrip(page);
  await page.reload();
  await expectAmeland(page);
  await openTrip(page, 'Texel');
  await page.reload();
  await expectTexel(page);
});
