import { expect, test, type Page } from '@playwright/test';

async function openNewTrip(page: Page, name: string) {
  await page.getByLabel('Trip name').fill(name);
  await page.getByRole('button', { name: 'Create trip' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'People' })).toBeVisible();
  await page.getByRole('tab', { name: 'Plan' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Plan' })).toBeVisible();
}

async function addItem(
  page: Page,
  title: string,
  opts: { kind?: 'Place' | 'Activity'; day?: string; note?: string } = {},
) {
  await page.getByRole('button', { name: 'Add place or activity' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add to the plan' });
  if (opts.kind) await sheet.getByText(opts.kind, { exact: true }).click();
  await sheet.getByLabel('What').fill(title);
  if (opts.day) await sheet.getByText(opts.day, { exact: true }).click();
  if (opts.note) await sheet.getByLabel(/Note/).fill(opts.note);
  await sheet.getByRole('button', { name: 'Add to plan' }).click();
  await expect(sheet).toBeHidden();
}

/** After a reload: back into the trip (it has no group yet, so it opens on People) and its Plan. */
async function reopenPlan(page: Page, name: string) {
  await page.reload();
  await page.getByRole('list', { name: 'Your trips' }).getByText(name).click();
  await page.getByRole('tab', { name: 'Plan' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Plan' })).toBeVisible();
}

/** The day headings on the Plan, in page order. */
function dayHeadings(page: Page) {
  return page.locator('main h2.section-title');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('dates are set, and an end before the start is refused', async ({ page }) => {
  await openNewTrip(page, 'Ardennes weekend');
  await expect(page.getByRole('heading', { name: 'Nothing planned yet' })).toBeVisible();

  await page.getByLabel('From').fill('2026-06-14');
  await page.getByLabel('To').fill('2026-06-12');
  await expect(page.getByRole('alert')).toHaveText('The trip can’t end before it starts.');

  await page.getByLabel('To').fill('2026-06-15');
  await expect(page.getByText('Sun 14 Jun – Mon 15 Jun 2026')).toBeVisible();

  await page.getByRole('button', { name: 'Change dates' }).click();
  const sheet = page.getByRole('dialog', { name: 'Trip dates' });
  await sheet.getByLabel('From').fill('2026-06-12');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByText('Fri 12 Jun – Mon 15 Jun 2026')).toBeVisible();

  await reopenPlan(page, 'Ardennes weekend');
  await expect(page.getByText('Fri 12 Jun – Mon 15 Jun 2026')).toBeVisible();
});

test('places and activities are added, edited and deleted, grouped by day', async ({ page }) => {
  await openNewTrip(page, 'Ardennes weekend');
  await page.getByLabel('From').fill('2026-06-12');
  await page.getByLabel('To').fill('2026-06-14');

  await addItem(page, 'Pick up groceries', { kind: 'Activity' });
  await addItem(page, 'Kayak the Ourthe', { kind: 'Activity', day: 'Sat 13' });
  await addItem(page, 'Cabin in Durbuy', { day: 'Fri 12', note: 'Check-in from 16:00' });

  await expect(dayHeadings(page)).toHaveText(['Fri 12 Jun', 'Sat 13 Jun', 'No day yet']);
  await expect(page.getByText('Check-in from 16:00')).toBeVisible();

  // Edit: give the groceries a day; "No day yet" goes away. Within a day, items keep the order
  // they were added in, so the groceries (added first) come before the cabin.
  await page.getByRole('button', { name: 'More for Pick up groceries' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit plan item' });
  await edit.getByLabel('What').fill('Groceries at the Delhaize');
  await edit.getByText('Fri 12', { exact: true }).click();
  await edit.getByRole('button', { name: 'Save' }).click();
  await expect(edit).toBeHidden();
  await expect(dayHeadings(page)).toHaveText(['Fri 12 Jun', 'Sat 13 Jun']);
  await expect(page.getByRole('list', { name: 'Fri 12 Jun' })).toContainText(
    /Groceries at the Delhaize.*Cabin in Durbuy/,
  );

  // Delete, confirming first.
  await page.getByRole('button', { name: 'More for Kayak the Ourthe' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete “Kayak the Ourthe”?' });
  await confirm.getByRole('button', { name: 'Delete' }).click();
  await expect(confirm).toBeHidden();
  await expect(dayHeadings(page)).toHaveText(['Fri 12 Jun']);

  await reopenPlan(page, 'Ardennes weekend');
  await expect(dayHeadings(page)).toHaveText(['Fri 12 Jun']);
  await expect(page.getByRole('list', { name: 'Fri 12 Jun' }).getByRole('listitem')).toHaveCount(2);
});

test('the last item on a long plan stays tappable above "+ Add" and the tab bar', async ({
  page,
}) => {
  await openNewTrip(page, 'Ardennes weekend');
  await page.getByLabel('From').fill('2026-06-12');
  await page.getByLabel('To').fill('2026-06-14');
  for (let i = 1; i <= 8; i++)
    await addItem(page, `Stop ${i}`, { day: i % 2 ? 'Fri 12' : 'Sat 13' });
  await addItem(page, 'Last one', { kind: 'Activity', note: 'About 3 hours' });

  // Scrolled to the very bottom, the last row's ⋯ button is what sits under a tap on it.
  await page.mouse.wheel(0, 5000);
  const last = page.getByRole('button', { name: 'More for Last one' });
  await expect
    .poll(() =>
      last.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return hit === el || el.contains(hit);
      }),
    )
    .toBe(true);
  await last.click();
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeVisible();
});
