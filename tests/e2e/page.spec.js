import { expect, test } from '@playwright/test';

const day = (page, date) => page.locator(`[data-day="${date}"]`);

const fillTrip = async (page, { name = 'Ardennes weekend', from = '2027-03-12', to = '2027-03-14', people = ['Anna', 'Bram', 'Daan'] } = {}) => {
  await page.getByLabel('Trip name').fill(name);
  await page.getByLabel('From').fill(from);
  await page.getByLabel('To', { exact: true }).fill(to);
  for (const [index, person] of people.entries()) {
    const field = page.getByLabel(`Person ${index + 1}`, { exact: true });
    if (!(await field.count())) await page.getByRole('button', { name: 'Add a person' }).click();
    await field.fill(person);
  }
};

const startTrip = async (page, details) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a trip' }).click();
  await fillTrip(page, details);
  await page.getByRole('button', { name: 'Save trip' }).click();
};

const addItem = async (page, date, text) => {
  await day(page, date).getByRole('button', { name: '+ Add something' }).click();
  await page.keyboard.type(text);
  await page.keyboard.press('Enter');
  await expect(day(page, date).getByRole('button', { name: text, exact: true })).toBeVisible();
};

test('without a trip the page shows the empty start, and Cancel goes back to it', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Trips');
  await expect(page.getByRole('heading', { name: 'No trip yet' })).toBeVisible();
  await expect(page.getByRole('button')).toHaveCount(1);
  await page.getByRole('button', { name: 'Start a trip' }).click();
  await expect(page.getByRole('heading', { name: 'New trip' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'No trip yet' })).toBeVisible();
});

test('a saved trip opens on Plan and is still there after reopening the page', async ({ page, context }) => {
  await startTrip(page, { people: ['Anna', 'Bram', 'Chloé', 'Daan'] });
  await addItem(page, '2027-03-12', 'Leave Utrecht at 16:00');
  await page.close();
  const again = await context.newPage();
  await again.goto('/');
  await expect(again.getByRole('heading', { name: 'Ardennes weekend' })).toBeVisible();
  await expect(again.getByText('Fri 12 – Sun 14 March · 4 people')).toBeVisible();
  await expect(again.getByRole('tab')).toHaveText(['Plan', 'Costs', 'Settle up']);
  await expect(again.getByRole('tab', { name: 'Plan' })).toHaveAttribute('aria-selected', 'true');
  await expect(day(again, '2027-03-12').getByRole('button', { name: 'Leave Utrecht at 16:00', exact: true })).toBeVisible();
});

test('a trip that breaks the rules is refused and not kept', async ({ page }) => {
  await startTrip(page, { name: '', to: '2027-03-11', people: ['Anna', 'anna'] });
  await expect(page.getByText('Give the trip a name.')).toBeVisible();
  await expect(page.getByText('The last day is before the first day.')).toBeVisible();
  await expect(page.getByText('anna is already on the list.')).toBeVisible();
  await expect(page.getByText('Add at least 3 people.')).toBeVisible();
  await expect(page.getByLabel('Trip name')).toBeFocused();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'No trip yet' })).toBeVisible();
});

test('a ninth person is refused', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a trip' }).click();
  await fillTrip(page, { people: [...'ABCDEFGH'] });
  await page.getByRole('button', { name: 'Add a person' }).click();
  await expect(page.getByText('A trip has at most 8 people.')).toBeVisible();
  await expect(page.getByPlaceholder('Name', { exact: true })).toHaveCount(8);
});

test('items are added, changed and removed per day, with the days in date order', async ({ page }) => {
  await startTrip(page);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Fri 12 March', 'Sat 13 March', 'Sun 14 March']);
  await addItem(page, '2027-03-13', 'Campfire');
  await addItem(page, '2027-03-14', 'Check out');
  await day(page, '2027-03-13').getByRole('button', { name: 'Campfire', exact: true }).click();
  await page.getByLabel('Change Campfire').fill('Big campfire');
  await page.keyboard.press('Enter');
  await expect(day(page, '2027-03-13').getByRole('listitem')).toHaveText(['Big campfire×', '+ Add something']);
  await page.getByRole('button', { name: 'Remove Big campfire' }).click();
  await expect(day(page, '2027-03-13').getByRole('listitem')).toHaveText(['Nothing planned yet', '+ Add something']);
  await expect(day(page, '2027-03-14').getByRole('listitem')).toHaveText(['Check out×', '+ Add something']);
});

test('clicking elsewhere keeps what was typed, and that click still works', async ({ page }) => {
  await startTrip(page);
  await addItem(page, '2027-03-13', 'Campfire');
  await day(page, '2027-03-12').getByRole('button', { name: '+ Add something' }).click();
  await page.keyboard.type('Leave at 16:00');
  await page.getByRole('button', { name: 'Remove Campfire' }).click();
  await expect(day(page, '2027-03-12').getByRole('listitem')).toHaveText(['Leave at 16:00×', '+ Add something']);
  await expect(day(page, '2027-03-13').getByRole('listitem')).toHaveText(['Nothing planned yet', '+ Add something']);
});

test('Change trip changes the details, and refuses dates that drop a planned day', async ({ page }) => {
  await startTrip(page);
  await addItem(page, '2027-03-14', 'Check out');
  await page.getByRole('button', { name: 'Change trip' }).click();
  await page.getByLabel('To', { exact: true }).fill('2027-03-13');
  await page.getByRole('button', { name: 'Save trip' }).click();
  await expect(page.getByText('Sun 14 March still has something planned. Remove that first.')).toBeVisible();
  await fillTrip(page, { name: 'Long weekend', to: '2027-03-15', people: ['Anna', 'Bram', 'Daan', 'Emma'] });
  await page.getByRole('button', { name: 'Save trip' }).click();
  await expect(page.getByRole('heading', { name: 'Long weekend' })).toBeVisible();
  await expect(page.getByText('Fri 12 – Mon 15 March · 4 people')).toBeVisible();
  await expect(day(page, '2027-03-14').getByRole('button', { name: 'Check out', exact: true })).toBeVisible();
});

test('a change in another tab shows up here', async ({ page, context }) => {
  await startTrip(page);
  const other = await context.newPage();
  await other.goto('/');
  await addItem(other, '2027-03-12', 'From the other tab');
  await expect(page.getByRole('button', { name: 'From the other tab', exact: true })).toBeVisible();
});

test('a browser that refuses to store says so and keeps the form', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('full'); }; });
  await startTrip(page);
  await expect(page.getByRole('alert')).toContainText('refused to keep the trip');
  await expect(page.getByLabel('Trip name')).toHaveValue('Ardennes weekend');
});

test('a mistyped year does not freeze the page', async ({ page }) => {
  await startTrip(page, { from: '0202-03-12' });
  await expect(page.getByRole('button', { name: 'Change trip' })).toBeVisible();
  expect(await page.locator('[data-day]').count()).toBeLessThan(500);
});

test('a long trip shows all its days, also on a very tall screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 20000 });
  await startTrip(page, { from: '2027-01-01', to: '2027-12-31' });
  await expect(page.locator('[data-day]')).toHaveCount(365);
});
