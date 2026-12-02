import { expect, test, type Page } from '@playwright/test';

/** A new trip with its group, ending on its Costs tab. */
async function openNewTrip(page: Page, name: string, people: string[]) {
  await page.getByLabel('Trip name').fill(name);
  await page.getByRole('button', { name: 'Create trip' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'People' })).toBeVisible();
  await addPeople(page, people);
  await page.getByRole('tab', { name: 'Costs' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Costs' })).toBeVisible();
}

async function addPeople(page: Page, people: string[]) {
  const input = page.locator('#new-person-name');
  for (const person of people) {
    await input.fill(person);
    await page.getByRole('button', { name: 'Add' }).click();
    await expect(page.getByRole('list', { name: 'People on this trip' })).toContainText(person);
  }
}

async function addCost(
  page: Page,
  cost: { what: string; amount: string; paidBy: string; skip?: string[] },
) {
  await page.getByRole('tab', { name: 'Costs' }).click();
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
  await page.getByRole('button', { name: 'Save cost' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Costs' })).toBeVisible();
}

async function openBalances(page: Page) {
  await page.getByRole('tab', { name: 'Balances' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Balances' })).toBeVisible();
}

const payments = (page: Page) =>
  page.getByRole('list', { name: 'Who pays whom' }).getByRole('listitem');
const balanceRows = (page: Page) =>
  page.getByRole('list', { name: 'Balances' }).getByRole('listitem');
const paybackRows = (page: Page) =>
  page.getByRole('list', { name: 'Paybacks made' }).getByRole('listitem');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('balances start empty and point to the costs', async ({ page }) => {
  await openNewTrip(page, 'Ardennes weekend', ['Sanne', 'Daan', 'Noor']);
  await openBalances(page);
  await expect(page.getByRole('heading', { name: 'Nothing to settle yet' })).toBeVisible();
  await page.getByRole('button', { name: 'Go to costs' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Costs' })).toBeVisible();
});

test('€10 over 3 people: balances, who pays whom, mark as paid, square and undo', async ({
  page,
}) => {
  await openNewTrip(page, 'Ardennes weekend', ['Sanne', 'Daan', 'Noor']);
  await addCost(page, { what: 'Coffee', amount: '10', paidBy: 'Sanne' });
  await openBalances(page);

  // Requirement 1 and 2: Sanne gets back 6.66 (her share is 3.34), the others owe 3.33 each.
  await expect(balanceRows(page)).toHaveCount(3);
  await expect(balanceRows(page).nth(0)).toContainText('+€6.66');
  await expect(balanceRows(page).nth(0)).toContainText('gets back');
  await expect(balanceRows(page).nth(1)).toContainText('−€3.33');
  await expect(balanceRows(page).nth(1)).toContainText('owes');
  await expect(balanceRows(page).nth(2)).toContainText('−€3.33');

  // Requirement 3: two payments for three people.
  await expect(payments(page)).toHaveCount(2);
  await expect(payments(page).nth(0)).toContainText(/Daan.*Sanne.*€3\.33/);
  await expect(payments(page).nth(1)).toContainText(/Noor.*Sanne.*€3\.33/);
  await expect(page.getByText('2 payments left to settle everyone up')).toBeVisible();

  // Requirement 5: mark both as paid.
  await payments(page).nth(0).getByRole('button', { name: 'Mark as paid' }).click();
  await expect(page.getByRole('status')).toContainText('Marked as paid: Daan → Sanne €3.33');
  await expect(payments(page)).toHaveCount(1);
  await payments(page).nth(0).getByRole('button', { name: 'Mark as paid' }).click();

  await expect(page.getByRole('heading', { name: 'Everyone is square' })).toBeVisible();
  await expect(page.getByText('All 2 payments are marked as paid.')).toBeVisible();
  await expect(paybackRows(page)).toHaveCount(2);
  for (let i = 0; i < 3; i++) await expect(balanceRows(page).nth(i)).toContainText('€0.00');

  // Survives a reload.
  await page.reload();
  await page.getByRole('list', { name: 'Your trips' }).getByText('Ardennes weekend').click();
  await openBalances(page);
  await expect(page.getByRole('heading', { name: 'Everyone is square' })).toBeVisible();

  // Undo on Noor's payback brings that payment back.
  await paybackRows(page).filter({ hasText: 'Noor' }).getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('heading', { name: 'Everyone is square' })).toBeHidden();
  await expect(payments(page)).toHaveCount(1);
  await expect(payments(page).nth(0)).toContainText(/Noor.*Sanne.*€3\.33/);
  await expect(paybackRows(page)).toHaveCount(1);
});

test('a late joiner owes nothing for earlier costs, and a new cost after paybacks gives a new list', async ({
  page,
}) => {
  await openNewTrip(page, 'Ardennes weekend', ['Sanne', 'Daan', 'Noor']);
  await addCost(page, { what: 'Cabin deposit', amount: '90', paidBy: 'Sanne' });

  // Requirement 4: Lars joins later.
  await page.getByRole('tab', { name: 'People' }).click();
  await addPeople(page, ['Lars']);
  await openBalances(page);
  await expect(balanceRows(page).nth(3)).toContainText('Lars');
  await expect(balanceRows(page).nth(3)).toContainText('€0.00');
  await expect(balanceRows(page).nth(3)).toContainText('settled');
  await expect(payments(page).filter({ hasText: 'Lars' })).toHaveCount(0);

  // Settle up the first cost.
  while ((await payments(page).count()) > 0) {
    await payments(page).nth(0).getByRole('button', { name: 'Mark as paid' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Everyone is square' })).toBeVisible();

  // Requirement 6: Lars pays €40 for himself and Noor after the paybacks.
  await addCost(page, {
    what: 'Pizza',
    amount: '40',
    paidBy: 'Lars',
    skip: ['Sanne', 'Daan'],
  });
  await openBalances(page);
  await expect(payments(page)).toHaveCount(1);
  await expect(payments(page).nth(0)).toContainText(/Noor.*Lars.*€20\.00/);
  await expect(paybackRows(page)).toHaveCount(2);
});
