import { expect, test, type Page } from '@playwright/test';

/**
 * The whole trip, walked through the screens in one go: create it, add the group, plan the days,
 * add costs (one not shared by everyone), read the balances and settle up until everyone is square.
 * Each screen's own details (validation, edit and delete, undo, late joiners) live in its own spec;
 * this one checks that the screens hand the same trip on to each other.
 */

async function addPeople(page: Page, names: string[]) {
  const input = page.locator('#new-person-name');
  for (const name of names) {
    await input.fill(name);
    await page.getByRole('button', { name: 'Add' }).click();
    await expect(page.getByRole('list', { name: 'People on this trip' })).toContainText(name);
  }
}

async function addPlanItem(
  page: Page,
  item: { title: string; kind: 'Place' | 'Activity'; day: string; note?: string },
) {
  await page.getByRole('button', { name: 'Add place or activity' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add to the plan' });
  await sheet.getByText(item.kind, { exact: true }).click();
  await sheet.getByLabel('What').fill(item.title);
  await sheet.getByText(item.day, { exact: true }).click();
  if (item.note) await sheet.getByLabel(/Note/).fill(item.note);
  await sheet.getByRole('button', { name: 'Add to plan' }).click();
  await expect(sheet).toBeHidden();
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

async function openTab(page: Page, name: 'People' | 'Plan' | 'Costs' | 'Balances') {
  await page.getByRole('tab', { name }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

const balanceRow = (page: Page, name: string) =>
  page.getByRole('list', { name: 'Balances' }).getByRole('listitem').filter({ hasText: name });
const payments = (page: Page) =>
  page.getByRole('list', { name: 'Who pays whom' }).getByRole('listitem');
const paybackRows = (page: Page) =>
  page.getByRole('list', { name: 'Paybacks made' }).getByRole('listitem');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('a weekend trip from start to "Everyone is square"', async ({ page }) => {
  // 1. Create the trip and add the group.
  await expect(page.getByRole('heading', { name: 'No trips yet' })).toBeVisible();
  await page.getByLabel('Trip name').fill('Ardennes weekend');
  await page.getByRole('button', { name: 'Create trip' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'People' })).toBeVisible();
  await addPeople(page, ['Sanne', 'Daan', 'Noor']);
  await expect(page.getByText('3 of 8 people')).toBeVisible();

  // 2. Plan the weekend: dates, a place on Friday and an activity on Saturday.
  await openTab(page, 'Plan');
  await page.getByLabel('From').fill('2026-06-12');
  await page.getByLabel('To').fill('2026-06-14');
  await expect(page.getByText('Fri 12 Jun – Sun 14 Jun 2026')).toBeVisible();
  await addPlanItem(page, {
    title: 'Cabin in Durbuy',
    kind: 'Place',
    day: 'Fri 12',
    note: 'Check-in from 16:00',
  });
  await addPlanItem(page, { title: 'Kayak the Ourthe', kind: 'Activity', day: 'Sat 13' });
  await expect(page.locator('main h2.section-title')).toHaveText(['Fri 12 Jun', 'Sat 13 Jun']);
  await expect(page.getByRole('list', { name: 'Fri 12 Jun' })).toContainText('Cabin in Durbuy');
  await expect(page.getByRole('list', { name: 'Sat 13 Jun' })).toContainText('Kayak the Ourthe');

  // 3. Costs: two shared by everyone, the kayak only by Daan and Noor.
  await openTab(page, 'Costs');
  await addCost(page, { what: 'Cabin', amount: '240', paidBy: 'Sanne', date: '2026-06-12' });
  await addCost(page, { what: 'Groceries', amount: '45,00', paidBy: 'Daan', date: '2026-06-12' });
  await addCost(page, {
    what: 'Kayak rental',
    amount: '60',
    paidBy: 'Noor',
    skip: ['Sanne'],
    date: '2026-06-13',
  });
  await expect(page.locator('.total-amount')).toHaveText('€345.00');
  await expect(
    page.getByRole('list', { name: 'Costs' }).getByRole('listitem').filter({ hasText: 'Kayak' }),
  ).toContainText('Noor paid · Daan, Noor · Sat 13 Jun');

  // 4. Balances. Shares: Sanne 80 + 15 = 95, Daan and Noor 80 + 15 + 30 = 125 each.
  //    Sanne paid 240 (+145), Daan paid 45 (−80), Noor paid 60 (−65).
  await openTab(page, 'Balances');
  await expect(balanceRow(page, 'Sanne')).toContainText('+€145.00');
  await expect(balanceRow(page, 'Sanne')).toContainText('gets back');
  await expect(balanceRow(page, 'Daan')).toContainText('−€80.00');
  await expect(balanceRow(page, 'Daan')).toContainText('owes');
  await expect(balanceRow(page, 'Noor')).toContainText('−€65.00');
  await expect(balanceRow(page, 'Noor')).toContainText('owes');

  // Who pays whom: two payments, both to Sanne.
  await expect(payments(page)).toHaveCount(2);
  await expect(payments(page).filter({ hasText: 'Daan' })).toContainText(/Daan.*Sanne.*€80\.00/);
  await expect(payments(page).filter({ hasText: 'Noor' })).toContainText(/Noor.*Sanne.*€65\.00/);
  await expect(page.getByText('2 payments left to settle everyone up')).toBeVisible();

  // 5. Mark every payment as paid.
  for (let left = 2; left > 0; left--) {
    await payments(page).nth(0).getByRole('button', { name: 'Mark as paid' }).click();
    await expect(payments(page)).toHaveCount(left - 1);
  }
  await expect(page.getByRole('heading', { name: 'Everyone is square' })).toBeVisible();
  await expect(page.getByText('All 2 payments are marked as paid.')).toBeVisible();
  await expect(paybackRows(page)).toHaveCount(2);
  for (const name of ['Sanne', 'Daan', 'Noor'])
    await expect(balanceRow(page, name)).toContainText('€0.00');

  // 6. The whole trip is still there after a reload, and the trip list adds it up.
  await page.reload();
  const trips = page.getByRole('list', { name: 'Your trips' });
  await expect(trips).toContainText('12–14 Jun 2026 · 3 people');
  await expect(trips).toContainText('€345.00');
  await expect(trips).toContainText('3 costs');

  await trips.getByText('Ardennes weekend').click();
  await openTab(page, 'Plan');
  await expect(page.locator('main h2.section-title')).toHaveText(['Fri 12 Jun', 'Sat 13 Jun']);
  await openTab(page, 'Costs');
  await expect(page.getByRole('list', { name: 'Costs' }).getByRole('listitem')).toHaveCount(3);
  await openTab(page, 'Balances');
  await expect(page.getByRole('heading', { name: 'Everyone is square' })).toBeVisible();
});
