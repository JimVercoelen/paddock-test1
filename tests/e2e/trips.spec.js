import { expect, test } from '@playwright/test';

const heading = (page, name) => page.getByRole('heading', { level: 1, name });
const nameFields = (page) => page.getByRole('textbox', { name: 'Name', exact: true });

const fillTrip = async (page, tripName, people) => {
  await page.getByLabel('Trip name').fill(tripName);
  for (const [i, person] of people.entries()) await nameFields(page).nth(i).fill(person);
};

const startTrip = async (page, tripName) => {
  await page.goto('/#/new');
  await fillTrip(page, tripName, ['Anna', 'Ben', 'Cas']);
  await page.getByRole('button', { name: 'Start trip' }).click();
  await expect(heading(page, tripName)).toBeVisible();
};

test('invites you to start a trip when there are none, then lists it', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('No trips yet')).toBeVisible();
  await page.getByRole('button', { name: 'Start a trip' }).click();
  await expect(heading(page, 'Start a trip')).toBeVisible();

  await fillTrip(page, 'Texel', ['Anna', 'Ben', 'Cas']);
  await page.getByRole('button', { name: 'Start trip' }).click();
  await expect(heading(page, 'Texel')).toBeVisible();
  await page.getByRole('link', { name: 'Trips' }).click();
  await expect(page.getByRole('link', { name: /Texel/ })).toContainText('3 people');
});

test('starts with 3 name fields and stops adding at 8', async ({ page }) => {
  await page.goto('/#/new');
  await expect(nameFields(page)).toHaveCount(3);
  const add = page.getByRole('button', { name: '+ Add person' });
  for (let i = 4; i <= 8; i += 1) {
    await add.click();
    await expect(nameFields(page)).toHaveCount(i);
  }
  await expect(add).toBeHidden();
});

test('refuses an empty name, the same person twice and too few people', async ({ page }) => {
  await page.goto('/#/new');
  const start = page.getByRole('button', { name: 'Start trip' });

  await fillTrip(page, '', ['Anna', 'Ben', 'Cas']);
  await start.click();
  await expect(page.getByText('Give the trip a name.')).toBeVisible();

  await fillTrip(page, 'Texel', ['Anna', 'Ben', 'Anna']);
  await start.click();
  await expect(page.getByText('There is already an Anna. Make the names different.')).toBeVisible();

  await fillTrip(page, 'Texel', ['Anna', 'Ben', '']);
  await start.click();
  await expect(page.getByText('A trip needs at least 3 people.')).toBeVisible();
  await expect(heading(page, 'Start a trip')).toBeVisible();
});

test('a double click starts the trip once', async ({ page }) => {
  await page.goto('/#/new');
  await fillTrip(page, 'Texel', ['Anna', 'Ben', 'Cas']);
  await page.getByRole('button', { name: 'Start trip' }).dblclick();
  await expect(heading(page, 'Texel')).toBeVisible();
  await page.goto('/#/');
  await expect(page.getByRole('link', { name: /Texel/ })).toHaveCount(1);
});

test('Cancel saves nothing', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a trip' }).click();
  await fillTrip(page, 'Texel', ['Anna', 'Ben', 'Cas']);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByText('No trips yet')).toBeVisible();
});

test('a started and an opened trip show name, people and no costs', async ({ page }) => {
  const check = async () => {
    await expect(heading(page, 'Texel')).toBeVisible();
    for (const person of ['Anna', 'Ben', 'Cas']) await expect(page.getByText(person, { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'No costs yet' })).toBeVisible();
  };
  await startTrip(page, 'Texel');
  await check();
  await page.getByRole('link', { name: 'Trips' }).click();
  await page.getByRole('link', { name: /Texel/ }).click();
  await check();
});

test('renames a trip in place; an empty name brings the old one back', async ({ page }) => {
  await startTrip(page, 'Texel');
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Edit' }).click();
  const field = page.getByRole('textbox', { name: 'Trip name' });

  await field.fill('');
  await field.blur();
  await expect(field).toHaveValue('Texel');

  await field.fill('Vlieland');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('link', { name: /Vlieland/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('link', { name: /Vlieland/ })).toBeVisible();
});

test('deleting a trip asks first', async ({ page }) => {
  await startTrip(page, 'Texel');
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('Delete "Texel"?')).toBeVisible();
  await page.getByRole('button', { name: 'Keep it' }).click();
  await expect(page.getByRole('textbox', { name: 'Trip name' })).toHaveValue('Texel');

  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Delete trip' }).click();
  await expect(page.getByText('No trips yet')).toBeVisible();
});

test('trips are still there after the page is closed and opened again', async ({ page, context }) => {
  await startTrip(page, 'Texel');
  await page.close();
  const again = await context.newPage();
  await again.goto('/');
  await expect(again.getByRole('link', { name: /Texel/ })).toBeVisible();
});

test('reload and the back button keep you on your screen', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a trip' }).click();
  await page.reload();
  await expect(heading(page, 'Start a trip')).toBeVisible();

  await fillTrip(page, 'Texel', ['Anna', 'Ben', 'Cas']);
  await page.getByRole('button', { name: 'Start trip' }).click();
  await expect(heading(page, 'Texel')).toBeVisible();
  await page.reload();
  await expect(heading(page, 'Texel')).toBeVisible();

  await page.goBack();
  await expect(heading(page, 'Trips')).toBeVisible();
  await page.getByRole('button', { name: 'Start a trip' }).click();
  await expect(heading(page, 'Start a trip')).toBeVisible();
  await page.goBack();
  await expect(heading(page, 'Trips')).toBeVisible();
});

test('saved trips that cannot be read give an empty list', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('trips.v1', '{oops'));
  await page.goto('/');
  await expect(page.getByText('No trips yet')).toBeVisible();
});
