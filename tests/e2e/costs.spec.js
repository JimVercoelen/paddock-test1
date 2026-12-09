import { expect, test } from '@playwright/test';

const heading = (page, name) => page.getByRole('heading', { level: 1, name });
const paidBy = (page) => page.getByRole('radiogroup', { name: 'Who paid?' });
const joined = (page) => page.getByRole('group', { name: 'Who joined?' });
const costs = (page) => page.getByRole('region', { name: 'Costs' });
const people = (page) => page.getByRole('region', { name: 'People' });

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

test('shows each cost with who paid and who joined, and the total', async ({ page }) => {
  await startTrip(page);
  await addCost(page, 'Cabin', '240', 'Ben');
  await addCost(page, 'Groceries', '12,50', 'Anna', ['Cas']);

  await expect(costs(page).getByRole('link', { name: /Cabin/ })).toContainText('Ben paid · everyone joined');
  await expect(costs(page).getByRole('link', { name: /Cabin/ })).toContainText('€240,00');
  await expect(costs(page).getByRole('link', { name: /Groceries/ })).toContainText('Anna paid · Anna and Ben joined');
  await expect(costs(page).getByRole('listitem').filter({ hasText: 'Total' })).toContainText('€252,50');
  for (const name of ['Anna', 'Ben', 'Cas']) await expect(people(page).getByText(name, { exact: true })).toBeVisible();

  await page.reload();
  await expect(costs(page).getByRole('listitem').filter({ hasText: 'Total' })).toContainText('€252,50');
});

test('a new cost has nobody as payer, everyone joined, and shows the share', async ({ page }) => {
  await startTrip(page);
  await page.getByRole('button', { name: 'Add a cost' }).click();
  for (const name of ['Anna', 'Ben', 'Cas']) {
    await expect(paidBy(page).getByRole('radio', { name })).not.toBeChecked();
    await expect(joined(page).getByRole('checkbox', { name })).toBeChecked();
  }
  const hint = page.locator('#joined-hint');
  await expect(hint).toHaveText('Everyone');
  await page.getByLabel('Amount').fill('10');
  await expect(hint).toHaveText('3 people · €3,33 each');
  await pick(joined(page), 'Cas');
  await expect(hint).toHaveText('2 people · €5,00 each');
});

test('accepts an amount with a comma, a point or no decimals', async ({ page }) => {
  await startTrip(page);
  await addCost(page, 'Comma', '12,50', 'Anna');
  await addCost(page, 'Point', '12.50', 'Anna');
  await addCost(page, 'Whole', '12', 'Anna');
  await expect(costs(page).getByRole('link', { name: /Comma/ })).toContainText('€12,50');
  await expect(costs(page).getByRole('link', { name: /Point/ })).toContainText('€12,50');
  await expect(costs(page).getByRole('link', { name: /Whole/ })).toContainText('€12,00');
});

test('refuses a wrong amount with its message', async ({ page }) => {
  await startTrip(page);
  await page.getByRole('button', { name: 'Add a cost' }).click();
  for (const [amount, message] of [
    ['', 'Fill in an amount, like 12,50.'],
    ['abc', 'Fill in an amount, like 12,50.'],
    ['0', 'The amount must be more than €0.'],
    ['-5', 'The amount must be more than €0.'],
    ['1,234', 'Use at most two decimals, like 12,50.'],
  ]) {
    await page.getByLabel('Amount').fill(amount);
    await page.getByRole('button', { name: 'Save cost' }).click();
    await expect(page.locator('#cost-amount-error')).toHaveText(message);
  }
  await expect(heading(page, 'Add a cost')).toBeVisible();
});

test('a cost needs what it was, a payer and someone who joined', async ({ page }) => {
  await startTrip(page);
  await page.getByRole('button', { name: 'Add a cost' }).click();
  for (const name of ['Anna', 'Ben', 'Cas']) await pick(joined(page), name);
  await page.getByRole('button', { name: 'Save cost' }).click();
  await expect(page.getByText('Say what it was.')).toBeVisible();
  await expect(page.getByText('Pick who paid.')).toBeVisible();
  await expect(page.getByText('Tick at least one person who joined.')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'No costs yet' })).toBeVisible();
});

test('changes a cost, and removes it only after asking', async ({ page }) => {
  await startTrip(page);
  await addCost(page, 'Cabin', '240', 'Ben');

  await costs(page).getByRole('link', { name: /Cabin/ }).click();
  await expect(page.getByLabel('Amount')).toHaveValue('240,00');
  await page.getByLabel('Amount').fill('250');
  await page.getByRole('button', { name: 'Save cost' }).click();
  await expect(costs(page).getByRole('link', { name: /Cabin/ })).toContainText('€250,00');
  await expect(costs(page).getByRole('link', { name: /Cabin/ })).toHaveCount(1);

  await costs(page).getByRole('link', { name: /Cabin/ }).click();
  await page.getByRole('button', { name: 'Remove this cost' }).click();
  await expect(page.getByText('Remove "Cabin"?')).toBeVisible();
  await page.getByRole('button', { name: 'Keep it' }).click();
  await page.getByRole('button', { name: 'Remove this cost' }).click();
  await page.getByRole('button', { name: 'Remove cost', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'No costs yet' })).toBeVisible();
});

test('a double click saves the cost once', async ({ page }) => {
  await startTrip(page);
  await page.getByRole('button', { name: 'Add a cost' }).click();
  await page.getByLabel('What was it?').fill('Cabin');
  await page.getByLabel('Amount').fill('240');
  await pick(paidBy(page), 'Ben');
  await page.getByRole('button', { name: 'Save cost' }).dblclick();
  await expect(costs(page).getByRole('link', { name: /Cabin/ })).toHaveCount(1);
});

test('adds people up to 8 and renames one', async ({ page }) => {
  await startTrip(page);
  const add = people(page).getByRole('button', { name: '+ Add person' });
  for (const name of ['Dina', 'Eva', 'Finn', 'Gus', 'Hana']) {
    await add.click();
    await page.getByRole('textbox', { name: 'New person' }).fill(name);
    await page.getByRole('textbox', { name: 'New person' }).press('Tab');
  }
  await expect(add).toBeHidden();

  const first = page.getByRole('textbox', { name: 'Person 1' });
  await first.fill('Ben');
  await first.press('Tab');
  await expect(page.getByText('There is already a Ben. Make the names different.')).toBeVisible();
  await first.fill('');
  await first.press('Tab');
  await expect(first).toHaveValue('Anna');
  await first.fill('Anne');
  await people(page).getByRole('button', { name: 'Done' }).click();

  await page.reload();
  await expect(people(page).getByText('Anne', { exact: true })).toBeVisible();
  await expect(people(page).getByText('Hana', { exact: true })).toBeVisible();
});

test('Done keeps a refused name with its message', async ({ page }) => {
  await startTrip(page);
  await people(page).getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('textbox', { name: 'Person 1' }).fill('Ben');
  await people(page).getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('There is already a Ben. Make the names different.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Person 1' })).toHaveValue('Ben');
  await expect(page.getByRole('textbox', { name: 'Person 1' })).toBeFocused();
});

test('removes someone only when they are in no cost and 3 people stay', async ({ page }) => {
  await startTrip(page, ['Anna', 'Ben', 'Cas', 'Dina']);
  await addCost(page, 'Cabin', '240', 'Ben', ['Dina']);
  await addCost(page, 'Groceries', '30', 'Anna', ['Dina']);

  await people(page).getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('button', { name: 'Remove Cas' }).click();
  await expect(page.getByText("Cas can't be removed yet.")).toBeVisible();
  await expect(page.getByText('Cas paid for or joined 2 costs: Cabin and Groceries. Change those first.')).toBeVisible();

  await page.getByRole('button', { name: 'Remove Dina' }).click();
  await expect(page.getByRole('textbox', { name: /^Person/ })).toHaveCount(3);
  await expect(page.getByRole('button', { name: /^Remove/ })).toHaveCount(0);
});

test('reload keeps you on the cost form, and a cost that is gone shows its trip', async ({ page }) => {
  await startTrip(page);
  await page.getByRole('button', { name: 'Add a cost' }).click();
  await page.reload();
  await expect(heading(page, 'Add a cost')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(heading(page, 'Texel')).toBeVisible();

  await page.goto(`${page.url()}/cost/gone`);
  await expect(heading(page, 'Texel')).toBeVisible();
});
