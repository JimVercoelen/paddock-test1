// RIDE-4: add, list and total rides. Numbers refer to the ticket's acceptance criteria.
const { test, expect } = require('@playwright/test');
const { PAGE_URL, todayISO, form, addRide } = require('./helpers');

const total = (page) => page.getByTestId('total');
const totalSub = (page) => page.locator('#total-sub');
const rows = (page) => page.locator('#ride-list li.ride');

test.beforeEach(async ({ page }) => {
  await page.goto(PAGE_URL);
});

test('1. opens from a file with the empty state, 0 km and today\'s date', async ({ page }) => {
  expect(page.url()).toMatch(/^file:\/\//);
  await expect(page).toHaveTitle('Ride log');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ride log');
  await expect(total(page)).toHaveText('0km');
  await expect(totalSub(page)).toHaveText('No rides yet');
  await expect(page.locator('#empty-state')).toBeVisible();
  await expect(page.locator('#empty-state')).toContainText('No rides yet');
  await expect(page.locator('#ride-list')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Rides' })).toHaveText('Rides');
  await expect(form(page).date).toHaveValue(todayISO());
  await expect(form(page).km).toHaveAttribute('inputmode', 'decimal');
  await expect(page.locator('#ride-note-count')).toHaveText('0 / 140');
  await expect(page.getByRole('alert')).toBeHidden();
});

test('2. adding rides lists them newest first, updates the total and resets the form', async ({ page }) => {
  const f = form(page);
  await addRide(page, { date: '2026-11-22', km: '62', note: 'Coast road' });

  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('Sun 22 Nov 2026');
  await expect(rows(page).first().locator('.km')).toHaveText('62 km');
  await expect(rows(page).first().locator('.note')).toHaveText('Coast road');
  await expect(total(page)).toHaveText('62km');
  await expect(totalSub(page)).toHaveText('across 1 ride');
  await expect(page.locator('#ride-count')).toHaveText('1 ride');
  await expect(page.locator('#empty-state')).toBeHidden();

  // Distance and note clear, the date stays, focus is back on Distance.
  await expect(f.km).toHaveValue('');
  await expect(f.note).toHaveValue('');
  await expect(f.date).toHaveValue('2026-11-22');
  await expect(f.km).toBeFocused();
  await expect(page.locator('#ride-note-count')).toHaveText('0 / 140');

  await addRide(page, { date: '2026-11-29', km: '79.85' });
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).nth(0)).toContainText('Sun 29 Nov 2026');
  await expect(rows(page).nth(0).locator('.km')).toHaveText('79.85 km');
  await expect(rows(page).nth(0).locator('.note')).toHaveCount(0);
  await expect(rows(page).nth(1)).toContainText('Sun 22 Nov 2026');
  await expect(total(page)).toHaveText('141.85km');
  await expect(totalSub(page)).toHaveText('across 2 rides');
  await expect(page.locator('#ride-count')).toHaveText('2 rides');
});

test('2. a ride on the same date added later is listed first', async ({ page }) => {
  await addRide(page, { date: '2026-11-29', km: '10', note: 'first' });
  await addRide(page, { date: '2026-11-29', km: '20', note: 'second' });
  await expect(rows(page).nth(0).locator('.note')).toHaveText('second');
  await expect(rows(page).nth(1).locator('.note')).toHaveText('first');
});

for (const km of ['', '0', '-5', 'abc']) {
  test(`3. distance "${km}" shows the distance error and adds nothing`, async ({ page }) => {
    const f = form(page);
    await addRide(page, { km, note: 'kept' });
    await expect(page.locator('#ride-km-err')).toHaveText('Enter a distance above 0 km.');
    await expect(f.km).toHaveAttribute('aria-invalid', 'true');
    await expect(f.km).toBeFocused();
    await expect(f.note).toHaveValue('kept');
    await expect(rows(page)).toHaveCount(0);
    await expect(total(page)).toHaveText('0km');
    expect(await page.evaluate(() => localStorage.getItem('rideLog.rides.v1'))).toBeNull();
  });
}

test('3. a comma decimal is accepted', async ({ page }) => {
  await addRide(page, { km: '12,5' });
  await expect(page.locator('#ride-km-err')).toBeHidden();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first().locator('.km')).toHaveText('12.5 km');
  await expect(total(page)).toHaveText('12.5km');
});

test('3. a 147-character note shows the length error, live counter included', async ({ page }) => {
  const f = form(page);
  await f.note.fill('x'.repeat(147));
  await expect(page.locator('#ride-note-count')).toHaveText('147 / 140');
  await f.km.fill('10');
  await f.add.click();
  await expect(page.locator('#ride-note-err')).toHaveText('Keep the note to 140 characters (now 147).');
  await expect(f.note).toHaveAttribute('aria-invalid', 'true');
  await expect(f.note).toBeFocused();
  await expect(rows(page)).toHaveCount(0);

  // A 140-character note is fine; the error and red border clear on a good add.
  await f.note.fill('x'.repeat(140));
  await f.add.click();
  await expect(rows(page)).toHaveCount(1);
  await expect(page.locator('#ride-note-err')).toBeHidden();
  await expect(f.note).not.toHaveAttribute('aria-invalid', 'true');
});

test('3. all field errors show at once and focus goes to the first failing field', async ({ page }) => {
  const f = form(page);
  await f.date.fill('');
  await f.note.fill('y'.repeat(150));
  await f.add.click();
  await expect(page.locator('#ride-date-err')).toHaveText('Pick the date of the ride.');
  await expect(page.locator('#ride-km-err')).toHaveText('Enter a distance above 0 km.');
  await expect(page.locator('#ride-note-err')).toHaveText('Keep the note to 140 characters (now 150).');
  await expect(f.date).toBeFocused();
  for (const input of [f.date, f.km, f.note]) {
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveCSS('border-top-color', 'rgb(180, 35, 24)');
  }
});

test('the note is shown as text, never as HTML', async ({ page }) => {
  await addRide(page, { km: '5', note: '<img src=x onerror="window.__xss=1"><b>bold</b>' });
  await expect(rows(page).first().locator('.note')).toHaveText('<img src=x onerror="window.__xss=1"><b>bold</b>');
  await expect(rows(page).first().locator('img, b')).toHaveCount(0);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
});

test.describe('4. when the browser refuses to save', () => {
  test.beforeEach(async ({ page }) => {
    // setItem throws while window.__failSave is true (like a full or blocked storage).
    await page.addInitScript(() => {
      window.__failSave = true;
      const real = Storage.prototype.setItem;
      Storage.prototype.setItem = function (...args) {
        if (window.__failSave) throw new DOMException('Quota exceeded', 'QuotaExceededError');
        return real.apply(this, args);
      };
    });
    await page.goto(PAGE_URL);
  });

  test('the banner shows, the ride isn\'t added and the typed values stay; it clears on the next good add', async ({ page }) => {
    const f = form(page);
    await addRide(page, { date: '2026-11-29', km: '42', note: 'Mountain pass' });

    const banner = page.getByRole('alert');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText("Couldn't save the ride in this browser");
    await expect(rows(page)).toHaveCount(0);
    await expect(total(page)).toHaveText('0km');
    await expect(f.date).toHaveValue('2026-11-29');
    await expect(f.km).toHaveValue('42');
    await expect(f.note).toHaveValue('Mountain pass');

    await page.evaluate(() => { window.__failSave = false; });
    await f.add.click();
    await expect(banner).toBeHidden();
    await expect(rows(page)).toHaveCount(1);
    await expect(total(page)).toHaveText('42km');
  });
});

test('4. storage blocked entirely: the page still opens and a save shows the banner', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Access denied', 'SecurityError'); }
    });
  });
  await page.goto(PAGE_URL);
  await expect(totalSub(page)).toHaveText('No rides yet');
  await addRide(page, { km: '8' });
  await expect(page.getByRole('alert')).toContainText("Couldn't save the ride in this browser");
  await expect(rows(page)).toHaveCount(0);
});

test('5. after a reload the rides and total are unchanged', async ({ page }) => {
  await addRide(page, { date: '2026-11-22', km: '62', note: 'Coast road' });
  await addRide(page, { date: '2026-11-29', km: '79.85' });
  await expect(total(page)).toHaveText('141.85km');

  await page.reload();
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).nth(0)).toContainText('Sun 29 Nov 2026');
  await expect(rows(page).nth(1)).toContainText('Coast road');
  await expect(total(page)).toHaveText('141.85km');
  await expect(totalSub(page)).toHaveText('across 2 rides');
});

test('broken stored data doesn\'t crash the page', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('rideLog.rides.v1', '{not json'));
  await page.reload();
  await expect(totalSub(page)).toHaveText('No rides yet');
  await addRide(page, { km: '3' });
  await expect(rows(page)).toHaveCount(1);
});

test('a ride added in another tab shows up here and isn\'t overwritten', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto(PAGE_URL);
  await addRide(other, { date: '2026-11-20', km: '15', note: 'other tab' });

  await expect(rows(page)).toHaveCount(1);
  await addRide(page, { date: '2026-11-21', km: '5' });
  await expect(rows(page)).toHaveCount(2);
  await expect(total(page)).toHaveText('20km');

  await other.reload();
  await expect(rows(other)).toHaveCount(2);
});
