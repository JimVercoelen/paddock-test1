import { expect, test } from '@playwright/test';

const startTrip = async (page, name = 'Ardennes', names = ['Anna', 'Ben', 'Cleo']) => {
  await page.getByRole('button', { name: 'Start a trip' }).click();
  const panel = page.getByRole('dialog');
  await panel.getByLabel('Trip name').fill(name);
  for (const [i, person] of names.entries()) await panel.locator(`#person-${i}`).fill(person);
  await panel.getByRole('button', { name: 'Start trip' }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
};

const paid = (page) => page.getByRole('group', { name: 'Who paid?' });
const joined = (page) => page.getByRole('group', { name: 'Who joined?' });
const save = (page) => page.getByRole('button', { name: 'Save cost' }).click();
const rows = (page) => page.locator('.cost-row');
const head = (page) => page.locator('.trip-head p');

const addCost = async (page, what, amount, payer) => {
  await page.getByRole('link', { name: 'Add a cost' }).click();
  await page.getByLabel('What was it?').fill(what);
  await page.getByLabel('Amount').fill(amount);
  await paid(page).getByRole('button', { name: payer }).click();
  await save(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Ardennes' })).toBeVisible();
};

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await startTrip(page);
});

test('adding a cost starts with nobody paying and everyone joining', async ({ page }) => {
  await page.getByRole('link', { name: 'Add a cost' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Add a cost' })).toBeVisible();
  await expect(page.getByLabel('What was it?')).toHaveValue('');
  await expect(page.getByLabel('Amount')).toHaveValue('');
  await expect(paid(page).getByRole('button')).toHaveCount(3);
  await expect(paid(page).getByRole('button', { pressed: true })).toHaveCount(0);
  await expect(joined(page).getByRole('button', { pressed: true })).toHaveCount(3);
});

for (const [typed, shown] of [
  ['12,50', '€12.50'],
  ['12.50', '€12.50'],
  ['12', '€12.00'],
]) {
  test(`the amount takes "${typed}"`, async ({ page }) => {
    await addCost(page, 'Dinner', typed, 'Anna');
    await expect(rows(page).locator('.amount')).toHaveText(shown);
  });
}

test('zero, a negative amount and more than two decimals are refused', async ({ page }) => {
  await page.getByRole('link', { name: 'Add a cost' }).click();
  await page.getByLabel('What was it?').fill('Dinner');
  await paid(page).getByRole('button', { name: 'Anna' }).click();
  for (const [typed, message] of [
    ['0', 'Use an amount above zero.'],
    ['-5', 'Use an amount above zero.'],
    ['12.505', 'Use cents at most, like 12.50.'],
  ]) {
    await page.getByLabel('Amount').fill(typed);
    await save(page);
    await expect(page.locator('#cost-amount-error')).toHaveText(message);
    await expect(page.getByRole('heading', { level: 1, name: 'Add a cost' })).toBeVisible();
  }
});

test('a cost that is not filled in is refused under each wrong field', async ({ page }) => {
  await page.getByRole('link', { name: 'Add a cost' }).click();
  for (const name of ['Anna', 'Ben', 'Cleo']) await joined(page).getByRole('button', { name }).click();
  await save(page);
  await expect(page.locator('#cost-what-error')).toHaveText('Say what it was.');
  await expect(page.locator('#cost-amount-error')).toHaveText('Fill in the amount, like 12.50.');
  await expect(page.locator('#paid-error')).toHaveText('Pick who paid.');
  await expect(page.locator('#joined-error')).toHaveText('Tick at least one person.');

  // A message goes away once its field is put right.
  await page.getByLabel('What was it?').fill('Dinner');
  await expect(page.locator('#cost-what-error')).toHaveCount(0);
  await paid(page).getByRole('button', { name: 'Anna' }).click();
  await expect(page.locator('#paid-error')).toHaveCount(0);
  await joined(page).getByRole('button', { name: 'Ben' }).click();
  await expect(page.locator('#joined-error')).toHaveCount(0);

  await page.getByRole('link', { name: '‹ Ardennes' }).click();
  await expect(page.getByRole('heading', { name: 'No costs yet' })).toBeVisible();
});

test('every cost is listed, newest first, with the amount, who paid and who joined', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'No costs yet' })).toBeVisible();
  await addCost(page, 'Dinner', '90', 'Anna');
  await page.getByRole('link', { name: 'Add a cost' }).click();
  await page.getByLabel('What was it?').fill('Fuel');
  await page.getByLabel('Amount').fill('42,50');
  await paid(page).getByRole('button', { name: 'Ben' }).click();
  await joined(page).getByRole('button', { name: 'Cleo' }).click();
  await save(page);

  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).locator('.row-title')).toHaveText(['Fuel', 'Dinner']);
  await expect(rows(page).locator('.row-sub')).toHaveText(['Ben paid · Anna, Ben', 'Anna paid · everyone']);
  await expect(rows(page).locator('.amount')).toHaveText(['€42.50', '€90.00']);
  await expect(page.getByRole('heading', { name: 'No costs yet' })).toHaveCount(0);
});

test('a tapped cost opens filled in, and Save cost changes it', async ({ page }) => {
  await addCost(page, 'Dinner', '90', 'Anna');
  await rows(page).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Change cost' })).toBeVisible();
  await expect(page.getByLabel('What was it?')).toHaveValue('Dinner');
  await expect(page.getByLabel('Amount')).toHaveValue('90.00');
  await expect(paid(page).getByRole('button', { pressed: true })).toHaveText('Anna');
  await expect(joined(page).getByRole('button', { pressed: true })).toHaveCount(3);

  await page.getByLabel('What was it?').fill('Lunch');
  await page.getByLabel('Amount').fill('30');
  await paid(page).getByRole('button', { name: 'Cleo' }).click();
  await save(page);
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).locator('.row-title')).toHaveText('Lunch');
  await expect(rows(page).locator('.row-sub')).toHaveText('Cleo paid · everyone');
  await expect(rows(page).locator('.amount')).toHaveText('€30.00');
});

test('Cancel changes nothing', async ({ page }) => {
  await addCost(page, 'Dinner', '90', 'Anna');
  await rows(page).click();
  await page.getByLabel('What was it?').fill('Lunch');
  await paid(page).getByRole('button', { name: 'Cleo' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(rows(page).locator('.row-title')).toHaveText('Dinner');
  await expect(rows(page).locator('.row-sub')).toHaveText('Anna paid · everyone');

  // Opening it again shows what is saved, not what was typed.
  await rows(page).click();
  await expect(page.getByLabel('What was it?')).toHaveValue('Dinner');
});

test('Remove cost takes it away', async ({ page }) => {
  await addCost(page, 'Dinner', '90', 'Anna');
  await rows(page).click();
  await page.getByRole('button', { name: 'Remove cost' }).click();
  await expect(page.getByRole('heading', { name: 'No costs yet' })).toBeVisible();
  await expect(rows(page)).toHaveCount(0);
});

test('the number of costs and the total show under the name and in the list, and follow every change', async ({ page }) => {
  const inList = page.locator('.trip-row');
  const toList = () => page.getByRole('link', { name: '‹ Trips' }).click();
  const toTrip = () => page.getByRole('link', { name: /Ardennes/ }).click();
  const check = async (label, underName) => {
    await expect(head(page)).toHaveText(`3 people · ${underName}`);
    await toList();
    await expect(inList).toContainText(label);
    await toTrip();
  };

  await check('no costs yet', 'no costs yet');
  await addCost(page, 'Cabin', '1200', 'Anna');
  await addCost(page, 'Food', '125', 'Ben');
  await check('2 costs · €1,325.00', '2 costs · €1,325.00 in total');

  await rows(page).filter({ hasText: 'Food' }).click();
  await page.getByLabel('Amount').fill('100');
  await save(page);
  await check('2 costs · €1,300.00', '2 costs · €1,300.00 in total');

  await rows(page).filter({ hasText: 'Cabin' }).click();
  await page.getByRole('button', { name: 'Remove cost' }).click();
  await check('1 cost · €100.00', '1 cost · €100.00 in total');
});

test('costs are still there after the page is closed and opened again', async ({ context, page }) => {
  await addCost(page, 'Dinner', '90', 'Anna');
  const address = page.url();
  await page.close();
  const again = await context.newPage();
  await again.goto(address);
  await expect(rows(again).locator('.row-title')).toHaveText('Dinner');
  await expect(rows(again).locator('.amount')).toHaveText('€90.00');
});

test('Back and reload stay on the cost screen, and leaving it returns to the trip', async ({ page }) => {
  const costScreen = page.getByRole('heading', { level: 1, name: 'Add a cost' });
  await page.getByRole('link', { name: 'Add a cost' }).click();
  await expect(costScreen).toBeVisible();
  await page.reload();
  await expect(costScreen).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ardennes' })).toBeVisible();

  // Saving leaves no cost screen behind: Back goes to the list.
  await addCost(page, 'Dinner', '90', 'Anna');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Trips' })).toBeVisible();
});

test('the address of a cost that is gone shows its trip', async ({ page }) => {
  await page.goto(`${page.url()}/cost/gone`);
  await expect(page.getByRole('heading', { level: 1, name: 'Ardennes' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'No costs yet' })).toBeVisible();
});

test('a quick double tap on Save cost adds the cost once', async ({ page }) => {
  await page.getByRole('link', { name: 'Add a cost' }).click();
  await page.getByLabel('What was it?').fill('Dinner');
  await page.getByLabel('Amount').fill('30');
  await paid(page).getByRole('button', { name: 'Anna' }).click();
  await page.getByRole('button', { name: 'Save cost' }).dblclick();
  await expect(page.getByRole('heading', { level: 1, name: 'Ardennes' })).toBeVisible();
  await expect(rows(page)).toHaveCount(1);
  await expect(head(page)).toContainText('1 cost · €30.00 in total');
});
