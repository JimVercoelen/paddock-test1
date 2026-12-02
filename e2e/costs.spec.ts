import { expect, test, type Page } from '@playwright/test';

/** A new trip with its group, ending on its Costs tab. */
async function openNewTrip(page: Page, name: string, people: string[]) {
  await page.getByLabel('Trip name').fill(name);
  await page.getByRole('button', { name: 'Create trip' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'People' })).toBeVisible();
  const input = page.locator('#new-person-name');
  for (const person of people) {
    await input.fill(person);
    await page.getByRole('button', { name: 'Add' }).click();
    await expect(page.getByRole('list', { name: 'People on this trip' })).toContainText(person);
  }
  await page.getByRole('tab', { name: 'Costs' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Costs' })).toBeVisible();
}

async function addCost(
  page: Page,
  cost: { what: string; amount: string; paidBy: string; skip?: string[]; date: string },
) {
  await page.getByRole('button', { name: /Add (a )?cost/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'New cost' })).toBeVisible();
  await page.getByLabel('What').fill(cost.what);
  await page.getByLabel('Amount').fill(cost.amount);
  await page
    .getByRole('group', { name: 'Paid by' })
    .getByText(cost.paidBy, { exact: true })
    .click();
  for (const name of cost.skip ?? []) {
    await page.getByRole('group', { name: 'Who joined' }).getByText(name, { exact: true }).click();
  }
  await page.getByLabel('Date').fill(cost.date);
  await page.getByRole('button', { name: 'Save cost' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Costs' })).toBeVisible();
}

async function reopenCosts(page: Page, name: string) {
  await page.reload();
  await page.getByRole('list', { name: 'Your trips' }).getByText(name).click();
  await page.getByRole('tab', { name: 'Costs' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Costs' })).toBeVisible();
}

const costRows = (page: Page) => page.getByRole('list', { name: 'Costs' }).getByRole('listitem');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('a cost needs an amount above zero, a payer and someone who joined', async ({ page }) => {
  await openNewTrip(page, 'Ardennes weekend', ['Sanne', 'Daan', 'Noor']);
  await expect(page.getByRole('heading', { name: 'No costs yet' })).toBeVisible();

  await page.getByRole('button', { name: 'Add a cost' }).click();
  await page.getByLabel('What').fill('Groceries');
  await page.getByLabel('Amount').fill('0');
  const joined = page.getByRole('group', { name: 'Who joined' });
  for (const name of ['Sanne', 'Daan', 'Noor'])
    await joined.getByText(name, { exact: true }).click();
  await page.getByRole('button', { name: 'Save cost' }).click();

  await expect(page.getByRole('alert')).toHaveText('Fix 3 things to save this cost.');
  await expect(page.getByText('Enter an amount above €0.00')).toBeVisible();
  await expect(page.getByText('Pick who paid')).toBeVisible();
  await expect(page.getByText('Tick at least one person who joined')).toBeVisible();

  await page.getByRole('button', { name: '‹ Costs' }).click();
  await expect(page.getByRole('heading', { name: 'No costs yet' })).toBeVisible();
});

test('the share each updates as people are ticked', async ({ page }) => {
  await openNewTrip(page, 'Ardennes weekend', ['Sanne', 'Daan', 'Noor']);
  await page.getByRole('button', { name: 'Add a cost' }).click();
  await page.getByLabel('Amount').fill('10');

  const joined = page.getByRole('group', { name: 'Who joined' });
  const shares = joined.locator('.amount');
  await expect(shares).toHaveText(['€3.34', '€3.33', '€3.33']);

  // "Tick everyone" sits on the "Who joined" line, above the list (not on top of it).
  const tickAll = await joined.getByRole('button', { name: 'Tick everyone' }).boundingBox();
  const list = await joined.getByRole('list').boundingBox();
  expect(tickAll!.y + tickAll!.height).toBeLessThanOrEqual(list!.y);

  await joined.getByText('Daan', { exact: true }).click();
  await expect(shares).toHaveText(['€5.00', '', '€5.00']);

  await joined.getByRole('button', { name: 'Tick everyone' }).click();
  await expect(shares).toHaveText(['€3.34', '€3.33', '€3.33']);
});

test('costs are added with a comma or a dot, edited and deleted, and survive a reload', async ({
  page,
}) => {
  await openNewTrip(page, 'Ardennes weekend', ['Sanne', 'Daan', 'Noor']);

  await addCost(page, { what: 'Groceries', amount: '12,50', paidBy: 'Noor', date: '2026-06-12' });
  await addCost(page, {
    what: 'Fuel',
    amount: '12.50',
    paidBy: 'Daan',
    skip: ['Sanne'],
    date: '2026-06-13',
  });

  await expect(page.getByText('Trip total')).toBeVisible();
  await expect(page.locator('.total-amount')).toHaveText('€25.00');
  await expect(costRows(page)).toHaveCount(2);
  await expect(costRows(page).nth(0)).toContainText('Fuel');
  await expect(costRows(page).nth(0)).toContainText('Daan paid · Daan, Noor · Sat 13 Jun');
  await expect(costRows(page).nth(0)).toContainText('€12.50');
  await expect(costRows(page).nth(1)).toContainText('Noor paid · Everyone · Fri 12 Jun');
  await expect(costRows(page).nth(1)).toContainText('€12.50');

  // Edit: the groceries were more.
  await costRows(page).getByText('Groceries').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Edit cost' })).toBeVisible();
  await expect(page.getByLabel('Amount')).toHaveValue('12.50');
  await page.getByLabel('Amount').fill('30,10');
  await page.getByRole('button', { name: 'Save cost' }).click();
  await expect(page.locator('.total-amount')).toHaveText('€42.60');

  await reopenCosts(page, 'Ardennes weekend');
  await expect(costRows(page).nth(1)).toContainText('€30.10');
  await expect(page.locator('.total-amount')).toHaveText('€42.60');

  // Delete, after confirming.
  await costRows(page).getByText('Fuel').click();
  await page.getByRole('button', { name: 'Delete cost' }).click();
  await page
    .getByRole('dialog', { name: 'Delete “Fuel”?' })
    .getByRole('button', { name: 'Delete' })
    .click();
  await expect(costRows(page)).toHaveCount(1);
  await expect(page.locator('.total-amount')).toHaveText('€30.10');

  await reopenCosts(page, 'Ardennes weekend');
  await expect(costRows(page)).toHaveCount(1);
  await expect(costRows(page).first()).toContainText('Groceries');
});
