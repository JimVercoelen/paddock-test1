import { expect, test } from '@playwright/test';
import { FRIENDS, TRIP, fillTrip, names, person, shot, startTrip } from './helpers.js';

const heading = (page, name) => page.getByRole('heading', { level: 1, name, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const kept = (page) => page.evaluate(() => localStorage.getItem('trip'));

test('with no trip kept the page shows the trip form', async ({ page }, info) => {
  await page.goto('/');
  await expect(heading(page, 'Start a trip')).toBeVisible();
  await expect(page).toHaveTitle('Start a trip');
  await expect(page.getByLabel('Trip name')).toHaveValue('');
  await expect(page.getByRole('textbox', { name: /^Person \d$/ })).toHaveCount(3);
  await shot(page, info, '01-empty-form');
});

test('a trip needs a name, dates in order and 3 to 8 people', async ({ page }, info) => {
  await page.goto('/');
  await button(page, 'Start trip').click();
  await expect(page.getByText('Give the trip a name.')).toBeVisible();
  await expect(page.getByText('Pick a start date. Pick an end date.')).toBeVisible();
  await shot(page, info, '02-nothing-filled');
  await fillTrip(page, { ...TRIP, start: '2026-12-13', end: '2026-12-11' });
  await button(page, 'Start trip').click();
  await expect(page.getByText("The trip can't end before it starts.")).toBeVisible();
  expect(await kept(page)).toBeNull();
  await shot(page, info, '02-end-before-start');
  for (let i = 0; i < 4; i += 1) await button(page, 'Add a person').click();
  await expect(page.getByRole('textbox', { name: /^Person \d$/ })).toHaveCount(8);
  await expect(button(page, 'Add a person')).toBeDisabled();
  await shot(page, info, '02-eight-people');
  for (let i = 8; i > 3; i -= 1) await page.getByRole('button', { name: /^Remove / }).last().click();
  await expect(page.getByRole('textbox', { name: /^Person \d$/ })).toHaveCount(3);
  for (const remove of await page.getByRole('button', { name: /^Remove / }).all()) await expect(remove).toBeDisabled();
  await shot(page, info, '02-three-people');
});

test('every person needs a name of their own', async ({ page }, info) => {
  await page.goto('/');
  await fillTrip(page, { ...TRIP, people: ['Sam', '', 'Sam'] });
  await shot(page, info, '03-filled');
  await button(page, 'Start trip').click();
  await expect(page.getByText('Give this person a name.')).toBeVisible();
  await expect(page.getByText('There is already someone called Sam.')).toBeVisible();
  expect(await kept(page)).toBeNull();
  await shot(page, info, '03-refused');
});

test('a refused save says at the field what to fix', async ({ page }, info) => {
  await page.goto('/');
  await fillTrip(page, { ...TRIP, name: '', people: ['Sam', '', 'Lotte'] });
  await shot(page, info, '04-filled');
  await button(page, 'Start trip').click();
  await expect(page.getByLabel('Trip name')).toHaveAccessibleDescription('Give the trip a name.');
  await expect(page.getByLabel('Trip name')).toBeFocused();
  await expect(person(page, 2)).toHaveAccessibleDescription('Give this person a name.');
  await expect(person(page, 1)).not.toHaveAttribute('aria-invalid');
  expect(await kept(page)).toBeNull();
  await shot(page, info, '04-refused');
  await page.getByLabel('Trip name').fill(TRIP.name);
  await person(page, 2).fill('Noor');
  await expect(page.getByText('Give the trip a name.')).toBeHidden();
  await expect(page.getByText('Give this person a name.')).toBeHidden();
  await shot(page, info, '04-fixed');
});

test('after saving the page shows the name, dates and people', async ({ page }, info) => {
  await page.goto('/');
  await fillTrip(page, TRIP);
  await shot(page, info, '05-filled');
  await button(page, 'Start trip').click();
  await expect(heading(page, TRIP.name)).toBeVisible();
  await expect(page.getByText('Fri 11 – Sun 13 Dec 2026')).toBeVisible();
  await expect(names(page)).toHaveText(FRIENDS);
  await expect(page).toHaveTitle(TRIP.name);
  await shot(page, info, '05-saved');
});

test('reloading or reopening shows the same trip', async ({ page, context }, info) => {
  await startTrip(page);
  await shot(page, info, '06-saved');
  await page.reload();
  await expect(heading(page, TRIP.name)).toBeVisible();
  await expect(names(page)).toHaveText(FRIENDS);
  await shot(page, info, '06-reloaded');
  await page.close();
  const again = await context.newPage();
  await again.goto('/');
  await expect(heading(again, TRIP.name)).toBeVisible();
  await expect(again.getByText('Fri 11 – Sun 13 Dec 2026')).toBeVisible();
  await expect(names(again)).toHaveText(FRIENDS);
  await shot(again, info, '06-reopened');
});

test('Change trip opens the form filled in and saves changes', async ({ page }, info) => {
  await startTrip(page);
  await shot(page, info, '07-trip');
  await button(page, 'Change trip').click();
  await expect(page.getByLabel('Trip name')).toHaveValue(TRIP.name);
  await expect(page.getByLabel('From')).toHaveValue(TRIP.start);
  await expect(page.getByLabel('Until')).toHaveValue(TRIP.end);
  for (const [index, friend] of FRIENDS.entries()) await expect(person(page, index + 1)).toHaveValue(friend);
  await shot(page, info, '07-filled-in');
  await page.getByLabel('Trip name').fill('Eifel weekend');
  await page.getByLabel('From').fill('2026-12-18');
  await page.getByLabel('Until').fill('2026-12-20');
  await person(page, 2).fill('Nora');
  await page.locator('h1').click();
  await shot(page, info, '07-edited');
  await button(page, 'Save').click();
  await expect(heading(page, 'Eifel weekend')).toBeVisible();
  await expect(page.getByText('Fri 18 – Sun 20 Dec 2026')).toBeVisible();
  await expect(names(page)).toHaveText(['Sam', 'Nora', 'Lotte', 'Daan']);
  await shot(page, info, '07-saved');
});

test('people can be added later, up to 8', async ({ page }, info) => {
  await startTrip(page);
  await button(page, 'Change trip').click();
  await shot(page, info, '08-form');
  const added = ['Mila', 'Finn', 'Tess', 'Bram'];
  for (const [index, friend] of added.entries()) {
    await button(page, 'Add a person').click();
    await person(page, FRIENDS.length + index + 1).fill(friend);
  }
  await expect(button(page, 'Add a person')).toBeDisabled();
  await shot(page, info, '08-eight');
  await button(page, 'Save').click();
  await expect(names(page)).toHaveText([...FRIENDS, ...added]);
  await shot(page, info, '08-saved');
});

test('a person can be removed later, never below 3', async ({ page }, info) => {
  await startTrip(page);
  await button(page, 'Change trip').click();
  await shot(page, info, '09-form');
  await button(page, 'Remove Noor').click();
  await expect(page.getByRole('textbox', { name: /^Person \d$/ })).toHaveCount(3);
  for (const friend of ['Sam', 'Lotte', 'Daan']) await expect(button(page, `Remove ${friend}`)).toBeDisabled();
  await shot(page, info, '09-removed');
  await button(page, 'Save').click();
  await expect(names(page)).toHaveText(['Sam', 'Lotte', 'Daan']);
  await shot(page, info, '09-saved');
});

test('Cancel leaves the trip as it was', async ({ page }, info) => {
  await startTrip(page);
  const before = await kept(page);
  await button(page, 'Change trip').click();
  await page.getByLabel('Trip name').fill('Something else');
  await button(page, 'Remove Daan').click();
  await shot(page, info, '10-edited');
  await button(page, 'Cancel').click();
  await expect(heading(page, TRIP.name)).toBeVisible();
  await expect(names(page)).toHaveText(FRIENDS);
  expect(await kept(page)).toBe(before);
  await shot(page, info, '10-unchanged');
});

test('a kept trip that cannot be read offers a new one', async ({ page }, info) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('trip', '{not a trip'));
  await page.reload();
  await expect(heading(page, "This trip can't be opened")).toBeVisible();
  await shot(page, info, '11-unreadable');
  await button(page, 'Start a new trip').click();
  await expect(heading(page, 'Start a trip')).toBeVisible();
  await shot(page, info, '11-new-form');
  await fillTrip(page, TRIP);
  await button(page, 'Start trip').click();
  await expect(heading(page, TRIP.name)).toBeVisible();
  await shot(page, info, '11-new-trip');
});

test('typed text is shown as text and never runs', async ({ page }, info) => {
  const code = '<img src=x onerror="window.ran=true">';
  const dialogs = [];
  page.on('dialog', (dialog) => dialogs.push(dialog.message()));
  await startTrip(page, { ...TRIP, name: code, people: ['<b>Sam</b>', 'Noor', 'Lotte'] });
  await expect(names(page).first()).toHaveText('<b>Sam</b>');
  await expect(page.locator('#app img, #app b')).toHaveCount(0);
  await shot(page, info, '12-page');
  await button(page, 'Change trip').click();
  await expect(page.getByLabel('Trip name')).toHaveValue(code);
  await shot(page, info, '12-form');
  expect(await page.evaluate(() => window.ran)).toBeUndefined();
  expect(dialogs).toEqual([]);
});

for (const [device, width, height] of [
  ['phone', 390, 844],
  ['laptop', 1100, 800],
]) {
  test(`the page and the form look like the design on a ${device}`, async ({ page }, info) => {
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(246, 244, 239)');
    await expect(button(page, 'Start trip')).toHaveCSS('background-color', 'rgb(15, 107, 92)');
    await fits();
    if (device === 'phone') {
      // One column: each field starts at the same left edge, below the one before.
      const fields = [page.getByLabel('Trip name'), page.getByLabel('From'), person(page, 1), person(page, 2)];
      const boxes = await Promise.all(fields.map((field) => field.boundingBox()));
      for (const [index, box] of boxes.entries()) {
        expect(box.x).toBeCloseTo(boxes[0].x, 0);
        if (index) expect(box.y).toBeGreaterThan(boxes[index - 1].y + boxes[index - 1].height);
      }
    }
    await shot(page, info, `13-${device}-empty`);
    await button(page, 'Start trip').click();
    await fits();
    await shot(page, info, `13-${device}-error`);
    await fillTrip(page, TRIP);
    await page.getByLabel('From').focus();
    await shot(page, info, `13-${device}-date-focus`);
    await page.locator('h1').click();
    await button(page, 'Start trip').click();
    await expect(heading(page, TRIP.name)).toBeVisible();
    await fits();
    await shot(page, info, `13-${device}-page`);
    await button(page, 'Change trip').click();
    await fits();
    await shot(page, info, `13-${device}-filled`);
    await page.evaluate(() => localStorage.setItem('trip', 'x'));
    await page.reload();
    await fits();
    await shot(page, info, `13-${device}-unreadable`);
  });
}
