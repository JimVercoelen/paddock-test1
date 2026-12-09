import { expect, test } from '@playwright/test';

const heading = (page, name) => page.getByRole('heading', { level: 1, name });
const paidBy = (page) => page.getByRole('radiogroup', { name: 'Who paid?' });
const joined = (page) => page.getByRole('group', { name: 'Who joined?' });
const payments = (page) => page.getByRole('region', { name: 'Who pays whom' });
const balances = (page) => page.getByRole('region', { name: 'Balances' });

const startTrip = async (page, names = ['Anna', 'Ben', 'Cas']) => {
  await page.goto('/#/new');
  await page.getByLabel('Trip name').fill('Texel');
  for (const [i, name] of names.entries()) {
    if (i >= 3) await page.getByRole('button', { name: '+ Add person' }).click();
    await page.getByRole('textbox', { name: 'Name', exact: true }).nth(i).fill(name);
  }
  await page.getByRole('button', { name: 'Start trip' }).click();
  await expect(heading(page, 'Texel')).toBeVisible();
};

// The chips hide their input, so a click goes to the visible name.
const pick = (group, name) => group.getByText(name, { exact: true }).click();

const addCost = async (page, what, amount, payer, absent = []) => {
  await page.getByRole('button', { name: 'Add a cost' }).click();
  await page.getByLabel('What was it?').fill(what);
  await page.getByLabel('Amount').fill(amount);
  await pick(paidBy(page), payer);
  for (const name of absent) await pick(joined(page), name);
  await page.getByRole('button', { name: 'Save cost' }).click();
  await expect(heading(page, 'Texel')).toBeVisible();
};

const openSettle = async (page) => {
  await page.getByRole('button', { name: 'Settle up' }).click();
  await expect(heading(page, 'Settle up')).toBeVisible();
};

test('Settle up shows the payments, biggest first, then the balances', async ({ page }) => {
  await startTrip(page, ['Anna', 'Ben', 'Cas', 'Dina']);
  await addCost(page, 'Cabin', '40', 'Ben');
  await addCost(page, 'Taxi', '10', 'Anna', ['Anna', 'Ben', 'Cas']);
  await openSettle(page);

  // Anna 10 - 10 = 0, Ben 40 - 10 = +30, Cas -10, Dina -20.
  await expect(payments(page).getByRole('listitem')).toHaveText([/Dina pays Ben.*€20,00/, /Cas pays Ben.*€10,00/]);
  await expect(balances(page).getByRole('listitem')).toHaveText([
    /Anna.*even.*€0,00/,
    /Ben.*gets back.*\+€30,00/,
    /Cas.*owes.*−€10,00/,
    /Dina.*owes.*−€20,00/,
  ]);
  const amounts = balances(page).locator('.amount');
  await expect(amounts.nth(0)).toHaveClass(/amount-even/);
  await expect(amounts.nth(1)).toHaveClass(/amount-plus/);
  await expect(amounts.nth(2)).toHaveClass(/amount-minus/);

  const first = await payments(page).boundingBox();
  const second = await balances(page).boundingBox();
  expect(first.y).toBeLessThan(second.y);

  await page.reload();
  await expect(heading(page, 'Settle up')).toBeVisible();
  await page.getByRole('link', { name: /Texel/ }).click();
  await expect(heading(page, 'Texel')).toBeVisible();
});

test('says there is nothing to settle without costs, and when everyone is even', async ({ page }) => {
  await startTrip(page);
  await openSettle(page);
  await expect(page.getByRole('heading', { name: 'Nothing to settle' })).toBeVisible();
  await expect(payments(page)).toHaveCount(0);
  await page.getByRole('link', { name: /Texel/ }).click();

  for (const name of ['Anna', 'Ben', 'Cas']) await addCost(page, `Round of ${name}`, '9', name);
  await openSettle(page);
  await expect(page.getByRole('heading', { name: 'Nothing to settle' })).toBeVisible();
  await expect(balances(page).getByText('€0,00')).toHaveCount(3);
});
