import { expect, test } from '@playwright/test';

const phone = { width: 390, height: 844 };
const computer = { width: 1280, height: 800 };

const startTrip = async (page, name, names = ['Anna', 'Ben', 'Cleo']) => {
  await page.getByRole('button', { name: 'Start a trip' }).click();
  const panel = page.getByRole('dialog');
  await panel.getByLabel('Trip name').fill(name);
  for (const [i, person] of names.entries()) {
    if (i >= 3) await panel.getByRole('button', { name: '+ Add someone' }).click();
    await panel.locator(`#person-${i}`).fill(person);
  }
  await panel.getByRole('button', { name: 'Start trip' }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
};

const chips = (page) => page.locator('.people .chip:not(.add)');

test('with no trips yet it says so and offers to start one', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Trips');
  await expect(page.getByRole('heading', { name: 'No trips yet' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start a trip' })).toBeVisible();
});

test('every trip is listed with its people, newest first', async ({ page }) => {
  await page.goto('/');
  await startTrip(page, 'Ardennes');
  await page.getByRole('link', { name: '‹ Trips' }).click();
  await startTrip(page, 'Texel', ['Daan', 'Eva', 'Finn', 'Gus']);
  await page.getByRole('link', { name: '‹ Trips' }).click();

  const rows = page.locator('.trip-row');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('Texel');
  await expect(rows.nth(0)).toContainText('4 people');
  await expect(rows.nth(1)).toContainText('Ardennes');
  await expect(rows.nth(1)).toContainText('3 people');
});

for (const [device, viewport] of Object.entries({ phone, computer })) {
  test(`Start a trip is a panel over the list on a ${device}, and Cancel closes it`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.getByRole('button', { name: 'Start a trip' }).click();
    const panel = page.getByRole('dialog');
    await expect(panel).toBeVisible();
    await expect(page.getByRole('heading', { name: 'No trips yet' })).toBeVisible();

    await expect
      .poll(async () => {
        const box = await panel.boundingBox();
        const below = viewport.height - (box.y + box.height);
        if (Math.abs(below) <= 1) return 'bottom';
        return Math.abs(below - box.y) <= 2 ? 'middle' : 'elsewhere';
      })
      .toBe(device === 'phone' ? 'bottom' : 'middle');

    await panel.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'No trips yet' })).toBeVisible();
  });
}

test('a trip that is not filled in right is refused under the wrong field', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a trip' }).click();
  const panel = page.getByRole('dialog');
  await panel.locator('#person-0').fill('Anna');
  await panel.getByRole('button', { name: 'Start trip' }).click();
  await expect(panel.locator('#trip-name-error')).toHaveText('Give the trip a name.');
  await expect(panel.locator('#person-1-error')).toHaveText('Add at least 3 people.');

  await panel.getByLabel('Trip name').fill('Ardennes');
  await panel.locator('#person-1').fill('Ben');
  await panel.locator('#person-2').fill('Anna');
  await panel.getByRole('button', { name: 'Start trip' }).click();
  await expect(panel.locator('#person-2-error')).toHaveText('Anna is in twice. Give everyone their own name.');
  await expect(panel).toBeVisible();

  // Typing in the field takes its message away, also after the panel is redrawn.
  await panel.locator('#person-2').fill('Cleo');
  await expect(panel.locator('#person-2-error')).toHaveCount(0);
  await panel.getByRole('button', { name: '+ Add someone' }).click();
  await expect(panel.locator('#person-2-error')).toHaveCount(0);
});

test('Add someone stops at 8 names in the new trip', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a trip' }).click();
  const panel = page.getByRole('dialog');
  for (let i = 0; i < 5; i++) await panel.getByRole('button', { name: '+ Add someone' }).click();
  await expect(panel.locator('input[id^="person-"]')).toHaveCount(8);
  await expect(panel.getByRole('button', { name: '+ Add someone' })).toHaveCount(0);
});

test('saving opens the trip with its name, the way back and its people', async ({ page }) => {
  await page.goto('/');
  await startTrip(page, 'Ardennes');
  await expect(chips(page)).toHaveText(['Anna', 'Ben', 'Cleo']);

  await page.getByRole('link', { name: '‹ Trips' }).click();
  await page.getByRole('link', { name: /Ardennes/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ardennes' })).toBeVisible();
  await expect(chips(page)).toHaveText(['Anna', 'Ben', 'Cleo']);
});

test('people are added, renamed and removed within 3 to 8', async ({ page }) => {
  await page.goto('/');
  await startTrip(page, 'Ardennes');
  const panel = page.getByRole('dialog');

  await chips(page).filter({ hasText: 'Anna' }).click();
  await expect(panel.getByRole('button', { name: 'Remove Anna' })).toBeDisabled();
  await expect(panel).toContainText('A trip needs at least 3 people.');
  await panel.getByLabel('Name').fill('');
  await panel.getByRole('button', { name: 'Save name' }).click();
  await expect(panel).toContainText('Give them a name.');
  await panel.getByLabel('Name').fill('Ben');
  await panel.getByRole('button', { name: 'Save name' }).click();
  await expect(panel).toContainText('Ben is already in this trip. Give everyone their own name.');
  await panel.getByLabel('Name').fill('Anouk');
  await panel.getByRole('button', { name: 'Save name' }).click();
  await expect(chips(page)).toHaveText(['Anouk', 'Ben', 'Cleo']);

  for (const name of ['Daan', 'Eva', 'Finn', 'Gus', 'Hana']) {
    await page.getByRole('button', { name: '+ Add someone' }).click();
    await panel.getByLabel('Name').fill(name);
    await panel.getByRole('button', { name: 'Add', exact: true }).click();
  }
  await expect(chips(page)).toHaveCount(8);
  await expect(page.getByRole('button', { name: '+ Add someone' })).toHaveCount(0);

  await chips(page).filter({ hasText: 'Hana' }).click();
  await panel.getByRole('button', { name: 'Remove Hana' }).click();
  await expect(chips(page)).toHaveCount(7);
});

test('someone in a cost cannot be removed', async ({ page }) => {
  const people = ['Anna', 'Ben', 'Cleo', 'Daan'].map((name) => ({ id: name.toLowerCase(), name }));
  const saved = {
    version: 1,
    trips: [
      {
        id: 't1',
        name: 'Ardennes',
        people,
        costs: [{ id: 'c1', what: 'Dinner', amountCents: 9000, paidBy: 'anna', joinedBy: ['ben'] }],
      },
    ],
  };
  await page.addInitScript((value) => localStorage.setItem('trips', value), JSON.stringify(saved));
  await page.goto('/#/trip/t1');
  await chips(page).filter({ hasText: 'Anna' }).click();
  const panel = page.getByRole('dialog');
  await expect(panel.getByRole('button', { name: 'Remove Anna' })).toBeDisabled();
  await expect(panel).toContainText("Anna is in a cost, so they can't be removed.");
});

test('removing a trip asks first', async ({ page }) => {
  await page.goto('/');
  await startTrip(page, 'Ardennes');
  await page.getByRole('link', { name: '‹ Trips' }).click();
  const panel = page.getByRole('dialog');

  await page.getByRole('button', { name: 'Remove Ardennes' }).click();
  await expect(panel.getByRole('heading', { name: 'Remove Ardennes?' })).toBeVisible();
  await panel.getByRole('button', { name: 'Keep it' }).click();
  await expect(page.locator('.trip-row')).toHaveCount(1);

  await page.getByRole('button', { name: 'Remove Ardennes' }).click();
  await panel.getByRole('button', { name: 'Remove trip' }).click();
  await expect(page.getByRole('heading', { name: 'No trips yet' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'No trips yet' })).toBeVisible();
});

test('trips are still there after the page is closed and opened again', async ({ context, page }) => {
  await page.goto('/');
  await startTrip(page, 'Ardennes');
  await page.close();
  const again = await context.newPage();
  await again.goto('/');
  await expect(again.locator('.trip-row')).toContainText('Ardennes');
});

test('Back and reload stay on the screen you were on', async ({ page }) => {
  await page.goto('/');
  await startTrip(page, 'Ardennes');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Ardennes' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Trips' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Trips' })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole('heading', { level: 1, name: 'Ardennes' })).toBeVisible();
});

test('a trip in the list stays a compact row on a computer', async ({ page }) => {
  await page.setViewportSize(computer);
  await page.goto('/');
  await startTrip(page, 'Ardennes');
  await page.getByRole('link', { name: '‹ Trips' }).click();
  await expect.poll(async () => (await page.locator('.trip-row').boundingBox())?.height).toBeLessThan(100);
});

test('the address of a trip that is gone shows the list', async ({ page }) => {
  await page.goto('/#/trip/gone');
  await expect(page.getByRole('heading', { level: 1, name: 'Trips' })).toBeVisible();
});

test('saved trips that cannot be read are left as they are', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('trips', 'not readable {'));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: "We can't read your saved trips" })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start a trip' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('trips'))).toBe('not readable {');
});
