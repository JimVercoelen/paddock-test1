// RIDE-5: delete a ride. Numbers refer to the ticket's acceptance criteria.
const { test, expect } = require('@playwright/test');
const { PAGE_URL, form, addRide } = require('./helpers');

const total = (page) => page.getByTestId('total');
const totalSub = (page) => page.locator('#total-sub');
const rows = (page) => page.locator('#ride-list li.ride');
const deleteButton = (page, name) => page.getByRole('button', { name });
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('rideLog.rides.v1') || '[]'));

// Answer the next confirm() with OK (accept) or Cancel, and remember its text.
function answerConfirm(page, accept) {
  const seen = [];
  page.once('dialog', async (dialog) => {
    seen.push({ type: dialog.type(), message: dialog.message() });
    if (accept) await dialog.accept();
    else await dialog.dismiss();
  });
  return seen;
}

test.beforeEach(async ({ page }) => {
  await page.goto(PAGE_URL);
  await addRide(page, { date: '2026-11-22', km: '40', note: 'Coast road' });
  await addRide(page, { date: '2026-11-29', km: '62' });
  await addRide(page, { date: '2026-11-15', km: '12.5' });
  await expect(rows(page)).toHaveCount(3);
  await expect(total(page)).toHaveText('114.5km');
});

test('each row has a quiet Delete button named after its ride', async ({ page }) => {
  const button = deleteButton(page, 'Delete ride of Sun 29 Nov 2026, 62 km');
  await expect(button).toHaveText('Delete');
  await expect(rows(page).nth(0).locator('button.del')).toHaveAccessibleName('Delete ride of Sun 29 Nov 2026, 62 km');
  await expect(rows(page).nth(1).locator('button.del')).toHaveAccessibleName('Delete ride of Sun 22 Nov 2026, 40 km');
  await expect(rows(page).nth(2).locator('button.del')).toHaveAccessibleName('Delete ride of Sun 15 Nov 2026, 12.5 km');
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(36);
});

test('1. Delete + OK removes only that ride and lowers the total and count', async ({ page }) => {
  answerConfirm(page, true);
  await deleteButton(page, 'Delete ride of Sun 22 Nov 2026, 40 km').click();

  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).nth(0)).toContainText('Sun 29 Nov 2026');
  await expect(rows(page).nth(1)).toContainText('Sun 15 Nov 2026');
  await expect(page.locator('#ride-list')).not.toContainText('Coast road');
  await expect(total(page)).toHaveText('74.5km');
  await expect(totalSub(page)).toHaveText('across 2 rides');
  await expect(page.locator('#ride-count')).toHaveText('2 rides');
  expect((await stored(page)).map((r) => r.km).sort()).toEqual([12.5, 62]);

  // Focus moves to the ride that took its place.
  await expect(deleteButton(page, 'Delete ride of Sun 15 Nov 2026, 12.5 km')).toBeFocused();
});

test('1. deleting the bottom ride moves focus to the one above', async ({ page }) => {
  answerConfirm(page, true);
  await deleteButton(page, 'Delete ride of Sun 15 Nov 2026, 12.5 km').click();
  await expect(rows(page)).toHaveCount(2);
  await expect(deleteButton(page, 'Delete ride of Sun 22 Nov 2026, 40 km')).toBeFocused();
});

test('2. Delete + Cancel changes nothing', async ({ page }) => {
  const before = await stored(page);
  const seen = answerConfirm(page, false);
  await deleteButton(page, 'Delete ride of Sun 29 Nov 2026, 62 km').click();

  await expect.poll(() => seen.length).toBe(1);
  await expect(rows(page)).toHaveCount(3);
  await expect(total(page)).toHaveText('114.5km');
  await expect(totalSub(page)).toHaveText('across 3 rides');
  expect(await stored(page)).toEqual(before);
});

test('3. the confirm text names the ride\'s date and km', async ({ page }) => {
  const seen = answerConfirm(page, false);
  await deleteButton(page, 'Delete ride of Sun 15 Nov 2026, 12.5 km').click();
  await expect.poll(() => seen.length).toBe(1);
  expect(seen[0]).toEqual({
    type: 'confirm',
    message: "Delete the ride of Sun 15 Nov 2026 (12.5 km)? This can't be undone."
  });
});

test('4. deleting the last ride shows the empty state and 0 km', async ({ page }) => {
  for (const name of [
    'Delete ride of Sun 29 Nov 2026, 62 km',
    'Delete ride of Sun 22 Nov 2026, 40 km',
    'Delete ride of Sun 15 Nov 2026, 12.5 km'
  ]) {
    answerConfirm(page, true);
    await deleteButton(page, name).click();
    await expect(deleteButton(page, name)).toHaveCount(0);
  }

  await expect(rows(page)).toHaveCount(0);
  await expect(page.locator('#ride-list')).toBeHidden();
  await expect(page.locator('#empty-state')).toBeVisible();
  await expect(page.locator('#empty-state')).toContainText('No rides yet');
  await expect(total(page)).toHaveText('0km');
  await expect(totalSub(page)).toHaveText('No rides yet');
  await expect(page.locator('#ride-count')).toBeHidden();
  await expect(form(page).km).toBeFocused();
  expect(await stored(page)).toEqual([]);
});

test('5. the deletion survives a reload', async ({ page }) => {
  answerConfirm(page, true);
  await deleteButton(page, 'Delete ride of Sun 29 Nov 2026, 62 km').click();
  await expect(rows(page)).toHaveCount(2);

  await page.reload();
  await expect(rows(page)).toHaveCount(2);
  await expect(deleteButton(page, 'Delete ride of Sun 29 Nov 2026, 62 km')).toHaveCount(0);
  await expect(total(page)).toHaveText('52.5km');
  await expect(totalSub(page)).toHaveText('across 2 rides');
});

test('a delete keeps a ride added in another tab, and the other tab follows', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto(PAGE_URL);
  await addRide(other, { date: '2026-11-30', km: '8', note: 'other tab' });
  await expect(rows(page)).toHaveCount(4);

  answerConfirm(page, true);
  await deleteButton(page, 'Delete ride of Sun 22 Nov 2026, 40 km').click();
  await expect(rows(page)).toHaveCount(3);
  await expect(page.locator('#ride-list')).toContainText('other tab');
  await expect(total(page)).toHaveText('82.5km');

  await expect(rows(other)).toHaveCount(3);
  await expect(total(other)).toHaveText('82.5km');
});

test('when the browser refuses to save the delete, the ride stays listed', async ({ page }) => {
  await page.evaluate(() => {
    Storage.prototype.setItem = function () {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    };
  });
  answerConfirm(page, true);
  await deleteButton(page, 'Delete ride of Sun 29 Nov 2026, 62 km').click();

  await expect(rows(page)).toHaveCount(3);
  await expect(deleteButton(page, 'Delete ride of Sun 29 Nov 2026, 62 km')).toBeVisible();
  await expect(total(page)).toHaveText('114.5km');
  expect(await stored(page)).toHaveLength(3);
});
