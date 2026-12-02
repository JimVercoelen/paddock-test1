import { expect, test, type Page } from '@playwright/test';

async function createTrip(page: Page, name: string) {
  await page.getByLabel('Trip name').fill(name);
  await page.getByRole('button', { name: 'Create trip' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'People' })).toBeVisible();
}

async function addPeople(page: Page, ...names: string[]) {
  const input = page.locator('#new-person-name');
  for (const name of names) {
    await input.fill(name);
    await page.getByRole('button', { name: 'Add' }).click();
    await expect(page.getByRole('list', { name: 'People on this trip' })).toContainText(name);
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('a new trip with 3 people is still there after a reload, in euro', async ({ page }) => {
  await createTrip(page, 'Ardennes weekend');
  await addPeople(page, 'Sanne', 'Daan', 'Noor');
  await expect(page.getByText('3 of 8 people')).toBeVisible();

  await page.reload();

  const trips = page.getByRole('list', { name: 'Your trips' });
  await expect(trips).toContainText('Ardennes weekend');
  await expect(trips).toContainText('No dates yet · 3 people');
  await expect(trips).toContainText('€0.00');

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('trips') ?? 'null'));
  expect(saved.version).toBe(1);
  expect(saved.trips[0].currency).toBe('EUR');

  await trips.getByText('Ardennes weekend').click();
  await expect(page.getByRole('tab', { name: 'Plan' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'People' }).click();
  await expect(page.getByRole('list', { name: 'People on this trip' })).toContainText(
    /Sanne.*Daan.*Noor/,
  );
});

test('a 9th person cannot be added and the page says why', async ({ page }) => {
  await createTrip(page, 'Big group');
  await addPeople(page, 'Ann', 'Bas', 'Cas', 'Dirk', 'Eva', 'Fem', 'Gijs', 'Hugo');

  await expect(page.getByText('8 of 8 people: a trip can have 8 at most')).toBeVisible();
  await expect(page.locator('#new-person-name')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Add' })).toBeDisabled();
});

test('broken storage does not crash the page', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('trips', '{not json'));
  await page.reload();

  await expect(page.getByRole('heading', { name: 'No trips yet' })).toBeVisible();
  await createTrip(page, 'Texel');
});

test('people can be added after costs exist', async ({ page }) => {
  await page.evaluate(() => {
    const person = (id: string, name: string, color: number) => ({ id, name, color });
    localStorage.setItem(
      'trips',
      JSON.stringify({
        version: 1,
        trips: [
          {
            id: 'trip-1',
            name: 'Ardennes weekend',
            currency: 'EUR',
            startDate: '2026-06-12',
            endDate: '2026-06-14',
            people: [person('p0', 'Sanne', 0), person('p1', 'Daan', 1), person('p2', 'Noor', 2)],
            planItems: [],
            costs: [
              {
                id: 'c1',
                what: 'Groceries',
                amountCents: 4520,
                paidBy: 'p0',
                joinedBy: ['p0', 'p1', 'p2'],
                date: '2026-06-12',
              },
            ],
            paybacks: [],
            createdAt: '2026-06-01T10:00:00.000Z',
          },
        ],
      }),
    );
  });
  await page.reload();

  const trips = page.getByRole('list', { name: 'Your trips' });
  await expect(trips).toContainText('12–14 Jun 2026 · 3 people');
  await expect(trips).toContainText('€45.20');
  await expect(trips).toContainText('1 cost');

  await trips.getByText('Ardennes weekend').click();
  await page.getByRole('tab', { name: 'People' }).click();
  await addPeople(page, 'Ivo');
  await expect(page.getByText('4 of 8 people')).toBeVisible();

  await page.getByRole('button', { name: 'Remove Noor' }).click();
  await expect(page.getByRole('alert')).toContainText("Noor can't be removed yet.");
});

test('deleting a trip asks to confirm first', async ({ page }) => {
  await createTrip(page, 'Texel');
  await addPeople(page, 'Sanne', 'Daan', 'Noor');
  await page.getByRole('button', { name: '‹ All trips' }).click();

  await page.getByRole('button', { name: 'More for Texel' }).click();
  await page.getByRole('menuitem', { name: 'Delete trip' }).click();
  const sheet = page.getByRole('dialog', { name: 'Delete “Texel”?' });
  await expect(sheet).toContainText('Its 3 people, plan and costs are removed from this phone.');

  await sheet.getByRole('button', { name: 'Keep it' }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('list', { name: 'Your trips' })).toContainText('Texel');

  await page.getByRole('button', { name: 'More for Texel' }).click();
  await page.getByRole('menuitem', { name: 'Delete trip' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete trip' }).click();
  await expect(page.getByRole('heading', { name: 'No trips yet' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'No trips yet' })).toBeVisible();
});

test('renaming a trip from its menu', async ({ page }) => {
  await createTrip(page, 'Texel');
  await page.getByRole('button', { name: '‹ All trips' }).click();

  await page.getByRole('button', { name: 'More for Texel' }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  const sheet = page.getByRole('dialog', { name: 'Rename trip' });
  await sheet.getByLabel('Trip name').fill('Texel 2026');
  await sheet.getByRole('button', { name: 'Save' }).click();

  await expect(page.getByRole('list', { name: 'Your trips' })).toContainText('Texel 2026');
});
