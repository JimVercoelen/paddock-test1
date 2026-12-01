// The ride log page in a real browser, opened straight from disk (file://).
// One test per case in the ticket's test plan; a screenshot per step in test-results/screens/.
const { test, expect } = require('@playwright/test');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const PAGE_URL = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const SCREENS = path.join(__dirname, '..', 'test-results', 'screens');

/** Opens the page with empty storage and collects script errors and requests. */
async function openPage(page) {
  const problems = { errors: [], requests: [] };
  page.on('pageerror', (error) => problems.errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') problems.errors.push(message.text()); });
  page.on('request', (request) => problems.requests.push(request.url()));
  await page.goto(PAGE_URL);
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  return problems;
}

async function snap(page, testInfo, step) {
  const name = testInfo.title.split(':')[0].replace(/\W+/g, '-') + '-' + step + '.png';
  await page.screenshot({ path: path.join(SCREENS, name), fullPage: true });
}

async function addRide(page, { date, km, note }) {
  if (date !== undefined) await page.fill('#ride-date', date);
  await page.fill('#ride-km', String(km));
  if (note !== undefined) await page.fill('#ride-note', note);
  await page.click('button[type="submit"]');
}

const rows = (page) => page.locator('#ride-list li');
const total = (page) => page.locator('#total-km');
const saved = (page) => page.evaluate(() => window.localStorage.getItem('ride-log.rides'));

test('1: adding a valid ride shows it and raises the total', async ({ page }, testInfo) => {
  await openPage(page);
  await expect(page.locator('#empty-list')).toBeVisible();
  await expect(total(page)).toHaveText('0 km');
  await snap(page, testInfo, '1-empty');

  await addRide(page, { date: '2026-11-20', km: '40', note: 'Coast road' });
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('2026-11-20');
  await expect(rows(page).first()).toContainText('40 km');
  await expect(rows(page).first()).toContainText('Coast road');
  await expect(total(page)).toHaveText('40 km');
  await expect(page.locator('#ride-km')).toHaveValue('');
  await expect(page.locator('#ride-note')).toHaveValue('');
  await expect(page.locator('#ride-date')).toHaveValue('2026-11-20');
  await expect(page.locator('#empty-list')).toBeHidden();
  await snap(page, testInfo, '2-added');
});

test('2: the newest date goes to the top', async ({ page }, testInfo) => {
  await openPage(page);
  await addRide(page, { date: '2026-11-20', km: '40', note: 'Coast road' });
  await addRide(page, { date: '2026-11-25', km: '12.5' });
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).nth(0)).toContainText('2026-11-25');
  await expect(rows(page).nth(1)).toContainText('2026-11-20');
  await expect(total(page)).toHaveText('52.5 km');
  await snap(page, testInfo, '1-newest-on-top');
});

test('3: wrong input shows an error and saves nothing', async ({ page }, testInfo) => {
  await openPage(page);
  await addRide(page, { date: '2026-11-20', km: '40' });
  const before = await saved(page);

  const cases = [
    { label: 'text', date: '2026-11-21', km: 'abc', field: '#ride-km' },
    { label: 'zero', date: '2026-11-21', km: '0', field: '#ride-km' },
    { label: 'negative', date: '2026-11-21', km: '-5', field: '#ride-km' },
    { label: 'empty', date: '2026-11-21', km: '', field: '#ride-km' },
    { label: 'no-date', date: '', km: '10', field: '#ride-date' }
  ];
  for (const c of cases) {
    await addRide(page, { date: c.date, km: c.km });
    await expect(page.locator('#form-error')).not.toHaveText('');
    await expect(page.locator(c.field)).toHaveAttribute('aria-invalid', 'true');
    await expect(rows(page)).toHaveCount(1);
    await expect(total(page)).toHaveText('40 km');
    expect(await saved(page)).toBe(before);
    await snap(page, testInfo, c.label);
  }
});

test('4: Delete then Cancel keeps the ride', async ({ page }, testInfo) => {
  await openPage(page);
  await addRide(page, { date: '2026-11-20', km: '40' });
  await addRide(page, { date: '2026-11-25', km: '12.5' });
  let asked = '';
  page.once('dialog', (dialog) => { asked = dialog.message(); dialog.dismiss(); });
  await rows(page).nth(0).getByRole('button', { name: /Delete/ }).click();
  expect(asked).toBe('Delete this ride?');
  await expect(rows(page)).toHaveCount(2);
  await expect(total(page)).toHaveText('52.5 km');
  await snap(page, testInfo, '1-cancelled');
});

test('5: Delete then OK removes the ride and lowers the total', async ({ page }, testInfo) => {
  await openPage(page);
  await addRide(page, { date: '2026-11-20', km: '40' });
  await addRide(page, { date: '2026-11-25', km: '12.5' });
  let asked = '';
  page.once('dialog', (dialog) => { asked = dialog.message(); dialog.accept(); });
  await rows(page).nth(0).getByRole('button', { name: /Delete/ }).click();
  expect(asked).toBe('Delete this ride?');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('2026-11-20');
  await expect(total(page)).toHaveText('40 km');
  expect(JSON.parse(await saved(page))).toHaveLength(1);
  await snap(page, testInfo, '1-deleted');
});

test('6: after a reload the rides and total are unchanged', async ({ page }, testInfo) => {
  await openPage(page);
  await addRide(page, { date: '2026-11-20', km: '40', note: 'Coast road' });
  await addRide(page, { date: '2026-11-25', km: '12.5' });
  const before = await rows(page).allInnerTexts();
  await snap(page, testInfo, '1-before');
  await page.reload();
  await expect(rows(page)).toHaveCount(2);
  expect(await rows(page).allInnerTexts()).toEqual(before);
  await expect(total(page)).toHaveText('52.5 km');
  await snap(page, testInfo, '2-after-reload');
});

test('7: the total shows at most 1 decimal', async ({ page }, testInfo) => {
  await openPage(page);
  await addRide(page, { date: '2026-11-20', km: '12.34' });
  await addRide(page, { date: '2026-11-21', km: '0.33' });
  await expect(total(page)).toHaveText('12.7 km');
  await expect(page.locator('#ride-list')).toContainText('12.34 km');
  await expect(page.locator('#ride-list')).toContainText('0.33 km');
  await snap(page, testInfo, '1-total');
});

test('8: works from file:// with no errors and no outside requests', async ({ page }, testInfo) => {
  const problems = await openPage(page);
  expect(page.url().startsWith('file://')).toBe(true);
  await addRide(page, { date: '2026-11-20', km: '40' });
  await expect(rows(page)).toHaveCount(1);
  expect(problems.errors).toEqual([]);
  expect(problems.requests.filter((url) => !url.startsWith('file://'))).toEqual([]);
  await snap(page, testInfo, '1-from-disk');
});

test('9: storage blocked: the page works for the visit and says so', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() { throw new DOMException('Blocked', 'SecurityError'); }
    });
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(PAGE_URL);
  await expect(page.locator('#storage-notice')).toBeVisible();
  await expect(page.locator('#storage-notice')).toHaveText("Rides can't be saved in this browser");
  await snap(page, testInfo, '1-notice');
  await addRide(page, { date: '2026-11-20', km: '40' });
  await expect(rows(page)).toHaveCount(1);
  await expect(total(page)).toHaveText('40 km');
  expect(errors).toEqual([]);
  await snap(page, testInfo, '2-added-anyway');
});

test('10: two tabs keep each other\'s rides', async ({ context }, testInfo) => {
  const first = await context.newPage();
  await openPage(first);
  const second = await context.newPage();
  await second.goto(PAGE_URL);

  await addRide(first, { date: '2026-11-20', km: '40' });
  await expect(rows(second)).toHaveCount(1); // the storage event redraws the other tab
  await addRide(second, { date: '2026-11-25', km: '12.5' });
  await expect(rows(first)).toHaveCount(2);
  await expect(rows(second)).toHaveCount(2);
  await expect(total(first)).toHaveText('52.5 km');
  await expect(total(second)).toHaveText('52.5 km');
  await snap(first, testInfo, '1-first-tab');
  await snap(second, testInfo, '2-second-tab');
});
