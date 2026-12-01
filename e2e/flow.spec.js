// RIDE-6: the ride log end to end, across RIDE-4 (add, list, total) and RIDE-5 (delete),
// plus the design's copy (RIDE-2) that the other specs don't check yet.
// Numbers refer to the Tests ticket's scenarios. Each step attaches a screenshot.
const { test, expect } = require('@playwright/test');
const { PAGE_URL, todayISO, form, addRide } = require('./helpers');

const total = (page) => page.getByTestId('total');
const totalSub = (page) => page.locator('#total-sub');
const count = (page) => page.locator('#ride-count');
const rows = (page) => page.locator('#ride-list li.ride');
const emptyState = (page) => page.locator('#empty-state');
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('rideLog.rides.v1') || '[]'));

async function shot(page, testInfo, name) {
  await testInfo.attach(name, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
}

// Rows as the person reads them, top to bottom: [date, km, note or ''].
async function listed(page) {
  return rows(page).evaluateAll((lis) => lis.map((li) => [
    li.querySelector('.date').textContent,
    li.querySelector('.km').textContent,
    li.querySelector('.note') ? li.querySelector('.note').textContent : ''
  ]));
}

// Click a row's Delete, answer the confirm with OK and return the confirm's text.
async function deleteRide(page, name) {
  const dialog = page.waitForEvent('dialog');
  const click = page.getByRole('button', { name }).click();
  const d = await dialog;
  const message = d.message();
  await d.accept();
  await click;
  await expect(page.getByRole('button', { name })).toHaveCount(0);
  return message;
}

async function expectEmpty(page) {
  await expect(rows(page)).toHaveCount(0);
  await expect(page.locator('#ride-list')).toBeHidden();
  await expect(emptyState(page)).toBeVisible();
  await expect(emptyState(page).locator('.big')).toHaveText('No rides yet');
  await expect(emptyState(page)).toContainText('Add your first ride above and it shows up here.');
  await expect(total(page)).toHaveText('0km');
  await expect(totalSub(page)).toHaveText('No rides yet');
  await expect(count(page)).toBeHidden();
}

const FIVE_RIDES = [
  ['Sun 29 Nov 2026', '79.85 km', 'Windy loop around the lake'],
  ['Sun 29 Nov 2026', '18.75 km', ''],
  ['Sun 22 Nov 2026', '62 km', 'Coast road'],
  ['Sun 15 Nov 2026', '12.5 km', ''],
  ['Sat 1 Nov 2025', '0.1 km', 'Round the block']
];

test('1. the full flow: add several rides, reload, delete one, delete all', async ({ page }, testInfo) => {
  // Opened from disk, empty.
  await page.goto(PAGE_URL);
  expect(page.url()).toMatch(/^file:\/\//);
  await expectEmpty(page);
  await expect(form(page).date).toHaveValue(todayISO());
  await shot(page, testInfo, '1-01 empty');

  // A wrong distance first: nothing added, the design's error shows.
  await addRide(page, { date: '2026-11-22', km: '0' });
  await expect(page.locator('#ride-km-err')).toHaveText('Enter a distance above 0 km.');
  await expect(rows(page)).toHaveCount(0);
  await shot(page, testInfo, '1-02 distance error');

  // Add rides out of date order: with and without notes, decimals, '12,5',
  // two on the same date (the later one added is listed first).
  await addRide(page, { date: '2026-11-22', km: '62', note: 'Coast road' });
  await expect(page.locator('#ride-km-err')).toBeHidden();
  await addRide(page, { date: '2026-11-15', km: '12,5' });
  await addRide(page, { date: '2026-11-29', km: '18.75' });
  await addRide(page, { date: '2025-11-01', km: '.1', note: '  Round the block  ' });
  await addRide(page, { date: '2026-11-29', km: '79.85', note: 'Windy loop around the lake' });

  // Order, count and total.
  const checkFive = async () => {
    await expect(rows(page)).toHaveCount(5); // waits for the render before reading the rows once
    expect(await listed(page)).toEqual(FIVE_RIDES);
    await expect(total(page)).toHaveText('173.2km');
    await expect(totalSub(page)).toHaveText('across 5 rides');
    await expect(count(page)).toHaveText('5 rides');
    await expect(emptyState(page)).toBeHidden();
  };
  await checkFive();
  expect((await stored(page)).map((r) => r.km).sort((a, b) => a - b)).toEqual([0.1, 12.5, 18.75, 62, 79.85]);
  await shot(page, testInfo, '1-03 five rides');

  // Reload: the same list and total.
  await page.reload();
  await checkFive();
  await shot(page, testInfo, '1-04 after reload');

  // Delete one: the confirm names the ride, the total and count drop.
  const confirmText = await deleteRide(page, 'Delete ride of Sun 22 Nov 2026, 62 km');
  expect(confirmText).toBe("Delete the ride of Sun 22 Nov 2026 (62 km)? This can't be undone.");
  expect(await listed(page)).toEqual(FIVE_RIDES.filter((r) => r[1] !== '62 km'));
  await expect(total(page)).toHaveText('111.2km');
  await expect(totalSub(page)).toHaveText('across 4 rides');
  await expect(count(page)).toHaveText('4 rides');
  await shot(page, testInfo, '1-05 one deleted');

  // Still so after a reload.
  await page.reload();
  await expect(rows(page)).toHaveCount(4);
  await expect(total(page)).toHaveText('111.2km');

  // Delete the rest, one by one; the total follows down to the last one.
  const rest = [
    ['Delete ride of Sun 29 Nov 2026, 79.85 km', '31.35km', 'across 3 rides'],
    ['Delete ride of Sun 29 Nov 2026, 18.75 km', '12.6km', 'across 2 rides'],
    ['Delete ride of Sun 15 Nov 2026, 12.5 km', '0.1km', 'across 1 ride']
  ];
  for (const [name, km, sub] of rest) {
    await deleteRide(page, name);
    await expect(total(page)).toHaveText(km);
    await expect(totalSub(page)).toHaveText(sub);
  }
  await expect(count(page)).toHaveText('1 ride');
  await deleteRide(page, 'Delete ride of Sat 1 Nov 2025, 0.1 km');

  // Empty again, also after a reload.
  await expectEmpty(page);
  expect(await stored(page)).toEqual([]);
  await shot(page, testInfo, '1-06 all deleted');
  await page.reload();
  await expectEmpty(page);
});

test('2. the design\'s copy on the page', async ({ page }, testInfo) => {
  await page.goto(PAGE_URL);
  const f = form(page);

  await expect(page).toHaveTitle('Ride log');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ride log');
  await expect(page.locator('#total-label')).toHaveText('Total distance');
  await expect(page.getByRole('heading', { name: 'Add a ride' })).toBeVisible();
  await expect(page.locator('label[for="ride-date"]')).toHaveText('Date');
  await expect(page.locator('label[for="ride-km"]')).toHaveText('Distance (km)');
  await expect(page.locator('label[for="ride-note"]')).toHaveText('Note (optional)');
  await expect(f.km).toHaveAttribute('placeholder', 'e.g. 12.5');
  await expect(f.note).toHaveAttribute('placeholder', 'e.g. Windy loop around the lake');
  await expect(f.add).toHaveText('Add ride');
  await expect(page.getByRole('heading', { name: 'Rides' })).toBeVisible();

  // Counter counts as you type.
  await f.note.fill('Windy loop around the lake, sunny');
  await expect(page.locator('#ride-note-count')).toHaveText('33 / 140');

  // Errors: all three at once.
  await f.date.fill('');
  await f.note.fill('x'.repeat(147));
  await f.add.click();
  await expect(page.locator('#ride-date-err')).toHaveText('Pick the date of the ride.');
  await expect(page.locator('#ride-km-err')).toHaveText('Enter a distance above 0 km.');
  await expect(page.locator('#ride-note-err')).toHaveText('Keep the note to 140 characters (now 147).');
  await shot(page, testInfo, '2-01 errors');

  // Filled row: date, km, note and the Delete button.
  await addRide(page, { date: '2026-11-29', km: '62', note: 'Coast road' });
  const row = rows(page).first();
  await expect(row.locator('.date')).toHaveText('Sun 29 Nov 2026');
  await expect(row.locator('.km')).toHaveText('62 km');
  await expect(row.locator('.note')).toHaveText('Coast road');
  await expect(row.locator('button.del')).toHaveText('Delete');
  await expect(row.locator('button.del')).toHaveAccessibleName('Delete ride of Sun 29 Nov 2026, 62 km');
  await expect(count(page)).toHaveText('1 ride');
  await expect(totalSub(page)).toHaveText('across 1 ride');
  await shot(page, testInfo, '2-02 one ride');
});

test('2. the save-failed banner shows the design\'s full text', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = function () {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    };
  });
  await page.goto(PAGE_URL);
  await addRide(page, { date: '2026-11-29', km: '42', note: 'Mountain pass' });

  const banner = page.getByRole('alert');
  await expect(banner).toBeVisible();
  await expect(banner.locator('b')).toHaveText("Couldn't save the ride in this browser");
  await expect(banner).toHaveText(
    "Couldn't save the ride in this browser" +
    "Your browser blocked or ran out of storage, so the ride wasn't added. " +
    'Check that this site may store data (private windows often block it) and try again.'
  );
  await expect(rows(page)).toHaveCount(0);
  await expect(total(page)).toHaveText('0km');
  await shot(page, testInfo, '2-03 save failed');
});
