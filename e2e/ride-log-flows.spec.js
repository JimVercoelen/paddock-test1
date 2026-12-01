// The ride log's flows from start to finish, the way a rider uses the page (RIDE-4).
// ride-log.spec.js checks each step on its own; these run them one after another on the
// same page and storage, and reload in between, so a step can't undo or leak into the next.
// Screenshots per step land in test-results/screens/ as flow-<n>-<step>.png.
const { test, expect } = require('@playwright/test');
const { openPage, snap, addRide, rows, total, saved } = require('./helpers');

const texts = (page) => rows(page).locator('.ride-date, .ride-km, .ride-note').allInnerTexts();

test('flow-1: add, wrong input, delete (Cancel then OK), reload keeps the rides and total', async ({ page }, testInfo) => {
  const problems = await openPage(page);

  // Add: three rides, two on the same date (the later one goes first).
  await addRide(page, { date: '2026-11-20', km: '40', note: 'Coast road' });
  await addRide(page, { date: '2026-11-25', km: '12.5', note: 'Morning loop' });
  await addRide(page, { date: '2026-11-25', km: '7.3' });
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).nth(0)).toContainText('7.3 km');
  await expect(rows(page).nth(1)).toContainText('Morning loop');
  await expect(rows(page).nth(2)).toContainText('Coast road');
  await expect(total(page)).toHaveText('59.8 km');
  await snap(page, testInfo, '1-added');

  // Wrong input: an error, the field marked, nothing saved; what was typed stays to fix.
  const before = await saved(page);
  await addRide(page, { date: '2026-11-26', km: '-5', note: 'Typo' });
  await expect(page.locator('#form-error')).toHaveText('The distance must be more than 0 km.');
  await expect(page.locator('#ride-km')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#ride-note')).toHaveValue('Typo');
  await expect(rows(page)).toHaveCount(3);
  await expect(total(page)).toHaveText('59.8 km');
  expect(await saved(page)).toBe(before);
  await snap(page, testInfo, '2-wrong-input');

  // Fixing it (and clearing the note): the ride is added and the error goes away.
  await addRide(page, { date: '2026-11-26', km: '5', note: '' });
  await expect(page.locator('#form-error')).toHaveText('');
  await expect(page.locator('#ride-km')).not.toHaveAttribute('aria-invalid', 'true');
  await expect(rows(page)).toHaveCount(4);
  await expect(rows(page).nth(0)).toContainText('2026-11-26');
  await expect(total(page)).toHaveText('64.8 km');
  await snap(page, testInfo, '3-fixed');

  // Delete the 12.5 km ride, Cancel: it stays.
  const target = rows(page).filter({ hasText: 'Morning loop' });
  let asked = '';
  page.once('dialog', (dialog) => { asked = dialog.message(); dialog.dismiss(); });
  await target.getByRole('button', { name: /Delete/ }).click();
  expect(asked).toBe('Delete this ride?');
  await expect(rows(page)).toHaveCount(4);
  await expect(total(page)).toHaveText('64.8 km');
  expect(JSON.parse(await saved(page))).toHaveLength(4);
  await snap(page, testInfo, '4-cancelled');

  // Delete it again, OK: only that ride goes and the total drops by 12.5.
  asked = '';
  page.once('dialog', (dialog) => { asked = dialog.message(); dialog.accept(); });
  await target.getByRole('button', { name: /Delete/ }).click();
  expect(asked).toBe('Delete this ride?');
  await expect(rows(page)).toHaveCount(3);
  await expect(page.locator('#ride-list')).not.toContainText('Morning loop');
  await expect(total(page)).toHaveText('52.3 km');
  const left = await texts(page);
  await snap(page, testInfo, '5-deleted');

  // Reload: the same three rides in the same order and the same total;
  // the deleted ride and the wrong input stay gone.
  await page.reload();
  await expect(rows(page)).toHaveCount(3);
  expect(await texts(page)).toEqual(left);
  await expect(total(page)).toHaveText('52.3 km');
  await expect(page.locator('#ride-list')).not.toContainText('Morning loop');
  await expect(page.locator('#ride-list')).not.toContainText('Typo');
  await expect(page.locator('#form-error')).toHaveText('');
  await snap(page, testInfo, '6-after-reload');

  expect(problems.errors).toEqual([]);
});

test('flow-2: deleting every ride leaves an empty log that stays empty after a reload', async ({ page }, testInfo) => {
  const problems = await openPage(page);
  await addRide(page, { date: '2026-11-20', km: '40' });
  await addRide(page, { date: '2026-11-25', km: '12.5' });
  await expect(total(page)).toHaveText('52.5 km');

  page.on('dialog', (dialog) => dialog.accept());
  await rows(page).nth(0).getByRole('button', { name: /Delete/ }).click();
  await expect(rows(page)).toHaveCount(1);
  await rows(page).nth(0).getByRole('button', { name: /Delete/ }).click();
  await expect(rows(page)).toHaveCount(0);
  await expect(page.locator('#empty-list')).toBeVisible();
  await expect(total(page)).toHaveText('0 km');
  await snap(page, testInfo, '1-all-deleted');

  await page.reload();
  await expect(rows(page)).toHaveCount(0);
  await expect(page.locator('#empty-list')).toBeVisible();
  await expect(total(page)).toHaveText('0 km');
  expect(JSON.parse(await saved(page))).toEqual([]);
  await snap(page, testInfo, '2-after-reload');

  expect(problems.errors).toEqual([]);
});

test('flow-3: rides added after a reload join the saved ones, and deleting still works', async ({ page }, testInfo) => {
  const problems = await openPage(page);
  await addRide(page, { date: '2026-11-20', km: '40', note: 'Coast road' });
  await page.reload();

  await addRide(page, { date: '2026-11-22', km: '15' });
  await expect(rows(page)).toHaveCount(2);
  await expect(total(page)).toHaveText('55 km');

  page.once('dialog', (dialog) => dialog.accept());
  await rows(page).filter({ hasText: 'Coast road' }).getByRole('button', { name: /Delete/ }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(total(page)).toHaveText('15 km');

  await page.reload();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('2026-11-22');
  await expect(total(page)).toHaveText('15 km');
  await snap(page, testInfo, '1-after-second-reload');

  expect(problems.errors).toEqual([]);
});
