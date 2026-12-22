import { expect, test } from '@playwright/test';
import {
  FRIENDS,
  TRIP,
  addCost,
  costRows,
  fillCost,
  fillTrip,
  joiner,
  names,
  payer,
  person,
  shot,
  startTrip,
} from './helpers.js';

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

const GROCERIES = { what: 'Groceries', amount: '86.40', paidBy: 'Sam' };
const KAYAK = { what: 'Kayak rental', amount: '45.00', paidBy: 'Sam', without: ['Daan'] };
const costTitle = (page, name) => heading(page, name);
const keptCosts = async (page) => JSON.parse(await kept(page)).costs;

test('costs: Add a cost opens the cost form', async ({ page }, info) => {
  await startTrip(page);
  await shot(page, info, 'c01-1');
  await button(page, 'Add a cost').click();
  await expect(costTitle(page, 'Add a cost')).toBeVisible();
  await expect(page.getByLabel('What was it?')).toHaveValue('');
  await expect(page.getByLabel('Amount')).toHaveValue('');
  for (const friend of FRIENDS) {
    await expect(payer(page, friend)).not.toBeChecked();
    await expect(joiner(page, friend)).toBeChecked();
  }
  await shot(page, info, 'c01-2');
});

test('costs: a cost needs a description, an amount, a payer and a joiner', async ({ page }, info) => {
  await startTrip(page);
  await button(page, 'Add a cost').click();
  for (const friend of FRIENDS) await joiner(page, friend).uncheck();
  await shot(page, info, 'c02-1');
  await button(page, 'Save').click();
  for (const text of ['Say what it was.', 'Type the amount, like 12.50.', 'Pick who paid.', 'Pick at least one person who joined.']) {
    await expect(page.getByText(text)).toBeVisible();
  }
  await shot(page, info, 'c02-2');
  await fillCost(page, { what: 'Fuel', amount: '0', paidBy: 'Daan' });
  await joiner(page, 'Sam').check();
  await button(page, 'Save').click();
  await expect(page.getByText('The amount must be more than €0.00.')).toBeVisible();
  expect(await keptCosts(page)).toEqual([]);
  await shot(page, info, 'c02-3');
  await page.getByLabel('Amount').fill('1000000');
  await button(page, 'Save').click();
  await expect(page.getByText('The amount can be at most €999999.99.')).toBeVisible();
  expect(await keptCosts(page)).toEqual([]);
  await shot(page, info, 'c02-4');
});

test('costs: the amount takes two decimals with a comma or a point', async ({ page }, info) => {
  await startTrip(page);
  await button(page, 'Add a cost').click();
  await fillCost(page, { what: 'Bread', amount: '12.345', paidBy: 'Noor' });
  await button(page, 'Save').click();
  await expect(page.getByLabel('Amount')).toHaveAccessibleDescription('Use at most two decimals, like 12.35.');
  expect(await keptCosts(page)).toEqual([]);
  await shot(page, info, 'c03-1');
  await page.getByLabel('Amount').fill('12,5');
  await shot(page, info, 'c03-2');
  await button(page, 'Save').click();
  await expect(costRows(page).filter({ hasText: 'Bread' })).toContainText('€12.50');
  await shot(page, info, 'c03-3');
  await addCost(page, { what: 'Ice', amount: '3.75', paidBy: 'Noor' });
  await expect(costRows(page).filter({ hasText: 'Ice' })).toContainText('€3.75');
  await shot(page, info, 'c03-4');
});

test('costs: the payer does not have to join', async ({ page }, info) => {
  await startTrip(page);
  await button(page, 'Add a cost').click();
  await fillCost(page, { what: 'Museum', amount: '30', paidBy: 'Sam', without: ['Sam'] });
  await expect(joiner(page, 'Sam')).not.toBeChecked();
  await shot(page, info, 'c04-1');
  await button(page, 'Save').click();
  await expect(costRows(page)).toContainText(['Sam paid · Noor, Lotte, Daan']);
  await shot(page, info, 'c04-2');
});

test('costs: a refused save says at the field what to fix', async ({ page }, info) => {
  await startTrip(page);
  await button(page, 'Add a cost').click();
  await shot(page, info, 'c05-1');
  await button(page, 'Save').click();
  await expect(page.getByLabel('What was it?')).toHaveAccessibleDescription('Say what it was.');
  await expect(page.getByLabel('What was it?')).toBeFocused();
  await expect(page.getByLabel('Amount')).toHaveAccessibleDescription('Type the amount, like 12.50.');
  await expect(page.getByRole('group', { name: 'Who paid?' })).toHaveAccessibleDescription('Pick who paid.');
  await expect(costTitle(page, 'Add a cost')).toBeVisible();
  await shot(page, info, 'c05-2');
  await fillCost(page, { what: 'Fuel', amount: '63', paidBy: 'Daan' });
  for (const text of ['Say what it was.', 'Type the amount, like 12.50.', 'Pick who paid.']) {
    await expect(page.getByText(text)).toBeHidden();
  }
  await shot(page, info, 'c05-3');
});

test('costs: the page lists every cost', async ({ page }, info) => {
  await startTrip(page);
  await addCost(page, GROCERIES);
  await shot(page, info, 'c06-1');
  await addCost(page, KAYAK);
  await expect(costRows(page)).toHaveCount(2);
  await expect(costRows(page).nth(0)).toContainText('Groceries Sam paid · everyone €86.40');
  await expect(costRows(page).nth(1)).toContainText('Kayak rental Sam paid · Sam, Noor, Lotte €45.00');
  await shot(page, info, 'c06-2');
});

test('costs: with no costs the page says so and offers to add one', async ({ page }, info) => {
  await startTrip(page);
  await expect(page.getByRole('heading', { name: 'No costs yet' })).toBeVisible();
  await expect(button(page, 'Add a cost')).toBeVisible();
  await shot(page, info, 'c07-1');
  await button(page, 'Add a cost').click();
  await expect(costTitle(page, 'Add a cost')).toBeVisible();
  await shot(page, info, 'c07-2');
});

test('costs: tapping a cost opens it filled in', async ({ page }, info) => {
  await startTrip(page);
  await addCost(page, KAYAK);
  await shot(page, info, 'c08-1');
  await costRows(page).getByRole('button').click();
  await expect(costTitle(page, 'Change cost')).toBeVisible();
  await expect(page.getByLabel('What was it?')).toHaveValue('Kayak rental');
  await expect(page.getByLabel('Amount')).toHaveValue('45.00');
  await expect(payer(page, 'Sam')).toBeChecked();
  await expect(joiner(page, 'Daan')).not.toBeChecked();
  await expect(joiner(page, 'Lotte')).toBeChecked();
  await shot(page, info, 'c08-2');
  await fillCost(page, { what: 'Canoe rental', amount: '60' });
  await button(page, 'Save').click();
  await expect(costRows(page)).toHaveText([/Canoe rental.*€60\.00/]);
  await shot(page, info, 'c08-3');
});

test('costs: a cost is removed only after confirming', async ({ page, context }, info) => {
  await startTrip(page);
  await addCost(page, KAYAK);
  await costRows(page).getByRole('button').click();
  await shot(page, info, 'c09-1');
  await button(page, 'Remove cost').click();
  const question = page.getByRole('dialog', { name: 'Remove Kayak rental?' });
  await expect(question).toContainText('€45.00, paid by Sam.');
  await shot(page, info, 'c09-2');
  await question.getByRole('button', { name: 'Keep it' }).click();
  await expect(question).toBeHidden();
  expect(await keptCosts(page)).toHaveLength(1);
  await shot(page, info, 'c09-3');
  await button(page, 'Remove cost').click();
  await question.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'No costs yet' })).toBeVisible();
  expect(await keptCosts(page)).toEqual([]);
  await shot(page, info, 'c09-4');
  // Removed in another tab while this one has the cost open.
  await addCost(page, GROCERIES);
  await costRows(page).getByRole('button').click();
  const other = await context.newPage();
  await other.goto('/');
  await costRows(other).getByRole('button').click();
  await button(other, 'Remove cost').click();
  await other.getByRole('dialog').getByRole('button', { name: 'Remove', exact: true }).click();
  await shot(other, info, 'c09-5');
  await other.close();
  await button(page, 'Save').click();
  await expect(page.getByText('This cost was removed in another tab.')).toBeVisible();
  expect(await keptCosts(page)).toEqual([]);
  await shot(page, info, 'c09-6');
});

test('costs: reloading or reopening shows the same costs', async ({ page, context }, info) => {
  const same = [/Groceries.*Sam paid · everyone.*€86\.40/, /Kayak rental.*Sam, Noor, Lotte.*€45\.00/];
  await startTrip(page);
  await addCost(page, GROCERIES);
  await addCost(page, KAYAK);
  await shot(page, info, 'c10-1');
  await page.reload();
  await expect(costRows(page)).toHaveText(same);
  await shot(page, info, 'c10-2');
  await page.close();
  const again = await context.newPage();
  await again.setViewportSize({ width: 1100, height: 800 });
  await again.goto('/');
  await expect(costRows(again)).toHaveText(same);
  await shot(again, info, 'c10-3');
});

test('costs: a person in a cost cannot be removed', async ({ page, context }, info) => {
  await startTrip(page);
  await button(page, 'Add a cost').click();
  await fillCost(page, { what: 'Museum', amount: '20', paidBy: 'Sam', without: ['Sam', 'Lotte', 'Daan'] });
  await button(page, 'Save').click();
  await shot(page, info, 'c11-1');
  await button(page, 'Change trip').click();
  // Sam only paid, Noor only joined.
  await expect(button(page, 'Remove Sam')).toBeDisabled();
  await expect(button(page, 'Remove Noor')).toBeDisabled();
  await expect(button(page, 'Remove Lotte')).toBeEnabled();
  await expect(button(page, 'Remove Daan')).toBeEnabled();
  await shot(page, info, 'c11-2');
  // Put in a cost in another tab while this form is open.
  const other = await context.newPage();
  await other.goto('/');
  await addCost(other, { what: 'Ice', amount: '4', paidBy: 'Daan' });
  await shot(other, info, 'c11-3');
  await other.close();
  await button(page, 'Remove Daan').click();
  await button(page, 'Save').click();
  await expect(page.getByText("Daan was put in a cost in another tab and can't be removed.")).toBeVisible();
  expect(JSON.parse(await kept(page)).people).toHaveLength(4);
  await shot(page, info, 'c11-4');
});

test('costs: the trip form says how many costs each person is in', async ({ page }, info) => {
  await startTrip(page);
  await addCost(page, GROCERIES);
  await addCost(page, KAYAK);
  await addCost(page, { what: 'Museum', amount: '20', paidBy: 'Noor', without: ['Sam', 'Lotte', 'Daan'] });
  await shot(page, info, 'c12-1');
  await button(page, 'Change trip').click();
  await expect(person(page, 1)).toHaveAccessibleDescription('In 2 costs');
  await expect(person(page, 2)).toHaveAccessibleDescription('In 3 costs');
  await expect(person(page, 3)).toHaveAccessibleDescription('In 2 costs');
  await expect(person(page, 4)).toHaveAccessibleDescription('In 1 cost');
  await shot(page, info, 'c12-2');
});

test('costs: typed text is shown as text and never runs', async ({ page }, info) => {
  const code = '<img src=x onerror="window.ran=true">';
  const dialogs = [];
  page.on('dialog', (dialog) => dialogs.push(dialog.message()));
  await startTrip(page);
  await button(page, 'Add a cost').click();
  await fillCost(page, { what: code, amount: '5', paidBy: 'Sam' });
  await shot(page, info, 'c13-1');
  await button(page, 'Save').click();
  await expect(costRows(page)).toContainText([code]);
  await expect(page.locator('#app img')).toHaveCount(0);
  await shot(page, info, 'c13-2');
  await costRows(page).getByRole('button').click();
  await expect(page.getByLabel('What was it?')).toHaveValue(code);
  await button(page, 'Remove cost').click();
  await expect(page.getByRole('dialog')).toContainText(`Remove ${code}?`);
  await expect(page.locator('#app img')).toHaveCount(0);
  await shot(page, info, 'c13-3');
  expect(await page.evaluate(() => window.ran)).toBeUndefined();
  expect(dialogs).toEqual([]);
});

for (const [device, width, height] of [
  ['phone', 390, 844],
  ['laptop', 1100, 800],
]) {
  test(`costs: the list, the form and the remove question look like the design on a ${device}`, async ({ page }, info) => {
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.setViewportSize({ width, height });
    await startTrip(page);
    await expect(button(page, 'Add a cost')).toHaveCSS('background-color', 'rgb(15, 107, 92)');
    await fits();
    await shot(page, info, `c14-${device}-1`);
    await button(page, 'Add a cost').click();
    await fits();
    await shot(page, info, `c14-${device}-2`);
    await button(page, 'Save').click();
    await expect(page.getByText('Say what it was.')).toHaveCSS('color', 'rgb(180, 69, 44)');
    await fits();
    await shot(page, info, `c14-${device}-3`);
    await fillCost(page, KAYAK);
    await button(page, 'Save').click();
    await addCost(page, GROCERIES);
    await expect(page.locator('.row-amount').first()).toHaveCSS('font-variant-numeric', 'tabular-nums');
    await fits();
    await shot(page, info, `c14-${device}-4`);
    await costRows(page).first().getByRole('button').click();
    await fits();
    await shot(page, info, `c14-${device}-5`);
    await button(page, 'Remove cost').click();
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Remove', exact: true })).toHaveCSS('background-color', 'rgb(180, 69, 44)');
    await fits();
    // The visible screen, not the whole page: the question sits over it.
    const path = process.env.SHOTS_DIR ? `${process.env.SHOTS_DIR}/c14-${device}-6.png` : info.outputPath('c14-6.png');
    await page.screenshot({ path });
  });
}

const balanceRows = (page) => page.getByRole('list', { name: 'Balances' }).getByRole('listitem');
const paymentRows = (page) => page.getByRole('list', { name: 'To settle up' }).getByRole('listitem');
const balanceOf = (page, name) => balanceRows(page).filter({ has: page.locator('.row-title', { hasText: name }) });
const spent = (page) => page.locator('.spent');
const nothing = (page) => page.getByText('Nothing to settle.');
// "+€12.50" or "−€12.50" as whole cents.
const toCents = (text) => (text.startsWith('−') ? -1 : 1) * Math.round(Number(text.replace(/[^\d.]/g, '')) * 100);
const balanceCents = async (page) => (await page.locator('.balance-amount').allTextContents()).map(toCents);

// The costs of the design's trip page.
const DESIGN_COSTS = [
  { what: 'Cabin', amount: '480', paidBy: 'Noor' },
  GROCERIES,
  { what: 'Fuel', amount: '63', paidBy: 'Daan', without: ['Noor'] },
  { what: 'Dinner on Saturday', amount: '132', paidBy: 'Lotte' },
  KAYAK,
];
const addDesignCosts = async (page) => {
  for (const cost of DESIGN_COSTS) await addCost(page, cost);
};

test('balances: each person sees what they paid minus their share', async ({ page }, info) => {
  await startTrip(page);
  await shot(page, info, 'b01-1');
  await addCost(page, { what: 'Bread', amount: '25', paidBy: 'Sam', without: ['Lotte', 'Daan'] });
  await expect(page.locator('.balance-amount')).toHaveText(['+€12.50', '−€12.50', '€0.00', '€0.00']);
  await shot(page, info, 'b01-2');
});

test('balances: a balance says owes or gets back, with paid and share', async ({ page }, info) => {
  await startTrip(page);
  await shot(page, info, 'b02-0');
  await addDesignCosts(page);
  await shot(page, info, 'b02-1');
  await expect(balanceRows(page)).toHaveText([
    /Sam\s*Paid €131\.40 · share €210\.60\s*−€79\.20\s*owes/,
    /Noor\s*Paid €480\.00 · share €189\.60\s*\+€290\.40\s*gets back/,
    /Lotte\s*Paid €132\.00 · share €210\.60\s*−€78\.60\s*owes/,
    /Daan\s*Paid €63\.00 · share €195\.60\s*−€132\.60\s*owes/,
  ]);
  await shot(page, info, 'b02-2');
});

test('balances: a cost is split only among the people who joined it', async ({ page }, info) => {
  await startTrip(page);
  await shot(page, info, 'b03-0');
  await addCost(page, { what: 'Museum', amount: '30', paidBy: 'Sam', without: ['Sam'] });
  await shot(page, info, 'b03-1');
  await expect(balanceRows(page)).toHaveText([
    /Paid €30\.00 · share €0\.00\s*\+€30\.00/,
    /Paid €0\.00 · share €10\.00\s*−€10\.00/,
    /Paid €0\.00 · share €10\.00\s*−€10\.00/,
    /Paid €0\.00 · share €10\.00\s*−€10\.00/,
  ]);
  await shot(page, info, 'b03-2');
});

test('balances: left-over cents go to who joined, in the order of the trip', async ({ page }, info) => {
  await startTrip(page);
  await shot(page, info, 'b04-0');
  await addCost(page, { what: 'Ice', amount: '10', paidBy: 'Sam', without: ['Daan'] });
  await shot(page, info, 'b04-1');
  await expect(balanceRows(page)).toHaveText([/share €3\.34/, /share €3\.33/, /share €3\.33/, /share €0\.00/]);
  await shot(page, info, 'b04-2');
});

test('balances: all balances add up to exactly zero', async ({ page }, info) => {
  await startTrip(page);
  await shot(page, info, 'b05-0');
  await addCost(page, { what: 'Ice', amount: '10', paidBy: 'Sam', without: ['Daan'] });
  await addCost(page, { what: 'Bread', amount: '0.05', paidBy: 'Noor', without: ['Sam'] });
  await addCost(page, { what: 'Fuel', amount: '100.01', paidBy: 'Daan' });
  await shot(page, info, 'b05-1');
  const cents = await balanceCents(page);
  expect(cents).toHaveLength(4);
  expect(cents.reduce((total, value) => total + value, 0)).toBe(0);
  await shot(page, info, 'b05-2');
});

test('balances: the page lists the fewest payments', async ({ page }, info) => {
  // Paying the largest debt first would take 5 payments here; 4 are enough.
  await startTrip(page, { ...TRIP, people: ['Sam', 'Noor', 'Lotte', 'Daan', 'Mila', 'Finn'] });
  await shot(page, info, 'b06-0');
  await addCost(page, { what: 'Cabin', amount: '6', paidBy: 'Sam', without: ['Sam', 'Noor', 'Mila', 'Finn'] });
  await addCost(page, { what: 'Fuel', amount: '4', paidBy: 'Noor', without: ['Sam', 'Noor', 'Lotte', 'Daan'] });
  await shot(page, info, 'b06-1');
  await expect(paymentRows(page)).toHaveText([
    /Lotte pays Sam\s*€3\.00/,
    /Daan pays Sam\s*€3\.00/,
    /Mila pays Noor\s*€2\.00/,
    /Finn pays Noor\s*€2\.00/,
  ]);
  await shot(page, info, 'b06-2');
});

test('balances: the page says how many payments settle everything', async ({ page }, info) => {
  await startTrip(page);
  await shot(page, info, 'b07-0');
  await addCost(page, { what: 'Bread', amount: '25', paidBy: 'Sam', without: ['Lotte', 'Daan'] });
  await expect(page.getByText('1 payment settles everything.')).toBeVisible();
  await shot(page, info, 'b07-1');
  await addCost(page, { what: 'Fuel', amount: '40', paidBy: 'Daan' });
  await expect(paymentRows(page)).toHaveCount(3);
  await expect(page.getByText('3 payments settle everything.')).toBeVisible();
  await shot(page, info, 'b07-2');
});

test('balances: after the listed payments every balance is zero', async ({ page }, info) => {
  await startTrip(page);
  await shot(page, info, 'b08-0');
  await addDesignCosts(page);
  await expect(paymentRows(page)).toHaveText([/Daan pays Noor\s*€132\.60/, /Sam pays Noor\s*€79\.20/, /Lotte pays Noor\s*€78\.60/]);
  await shot(page, info, 'b08-1');
  // Each payment entered as a cost: who pays it, for the one who receives it.
  for (const [from, amount] of [['Daan', '132.60'], ['Sam', '79.20'], ['Lotte', '78.60']]) {
    const others = FRIENDS.filter((friend) => friend !== 'Noor');
    await addCost(page, { what: `${from} paid back`, amount, paidBy: from, without: others });
  }
  await expect(page.locator('.balance-amount')).toHaveText(['€0.00', '€0.00', '€0.00', '€0.00']);
  await expect(nothing(page)).toBeVisible();
  await shot(page, info, 'b08-2');
});

test('balances: with nothing owed the page says Nothing to settle', async ({ page }, info) => {
  await startTrip(page);
  await expect(nothing(page)).toBeVisible();
  await shot(page, info, 'b09-1');
  await addCost(page, { what: 'Coffee', amount: '4', paidBy: 'Sam', without: ['Noor', 'Lotte', 'Daan'] });
  await expect(page.locator('.balance-amount')).toHaveText(['€0.00', '€0.00', '€0.00', '€0.00']);
  await expect(nothing(page)).toBeVisible();
  await expect(paymentRows(page)).toHaveCount(0);
  await shot(page, info, 'b09-2');
});

test('balances: the page shows what the group spent together', async ({ page }, info) => {
  await startTrip(page);
  await expect(spent(page)).toHaveCount(0);
  await shot(page, info, 'b10-1');
  await addCost(page, GROCERIES);
  await expect(spent(page)).toHaveText('Spent together €86.40');
  await shot(page, info, 'b10-2');
  await addCost(page, KAYAK);
  await expect(spent(page)).toHaveText('Spent together €131.40');
  await shot(page, info, 'b10-3');
});

test('balances: everything follows a change of a cost or the trip right away', async ({ page }, info) => {
  await startTrip(page);
  await shot(page, info, 'b11-0');
  await addCost(page, { what: 'Bread', amount: '20', paidBy: 'Sam' });
  await expect(spent(page)).toHaveText('Spent together €20.00');
  await shot(page, info, 'b11-1');
  await costRows(page).getByRole('button').click();
  await fillCost(page, { amount: '40' });
  await button(page, 'Save').click();
  await expect(spent(page)).toHaveText('Spent together €40.00');
  await expect(page.locator('.balance-amount')).toHaveText(['+€30.00', '−€10.00', '−€10.00', '−€10.00']);
  await expect(paymentRows(page)).toContainText(['€10.00', '€10.00', '€10.00']);
  await shot(page, info, 'b11-2');
  await button(page, 'Change trip').click();
  await person(page, 2).fill('Nora');
  await button(page, 'Save').click();
  await expect(balanceOf(page, 'Nora')).toContainText('−€10.00');
  await expect(paymentRows(page).filter({ hasText: 'Nora pays Sam' })).toHaveCount(1);
  await shot(page, info, 'b11-3');
  await costRows(page).getByRole('button').click();
  await button(page, 'Remove cost').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(spent(page)).toHaveCount(0);
  await expect(nothing(page)).toBeVisible();
  await expect(page.locator('.balance-amount')).toHaveText(['€0.00', '€0.00', '€0.00', '€0.00']);
  await shot(page, info, 'b11-4');
});

test('balances: 8 people and 100 costs still follow a change at once', async ({ page }, info) => {
  const people = ['Sam', 'Noor', 'Lotte', 'Daan', 'Mila', 'Finn', 'Tess', 'Bram'];
  await startTrip(page, { ...TRIP, people });
  await shot(page, info, 'b12-0');
  await page.evaluate(() => {
    const trip = JSON.parse(localStorage.getItem('trip'));
    trip.costs = Array.from({ length: 100 }, (_, index) => ({
      id: index + 1,
      what: `Cost ${index + 1}`,
      cents: 1000 + index * 137,
      paidBy: trip.people[index % 3].id,
      joined: trip.people.map((one) => one.id),
    }));
    localStorage.setItem('trip', JSON.stringify(trip));
  });
  await page.reload();
  await expect(costRows(page)).toHaveCount(100);
  await expect(spent(page)).toHaveText('Spent together €7781.50');
  await shot(page, info, 'b12-1');
  await costRows(page).first().getByRole('button').click();
  await fillCost(page, { amount: '500' });
  // From the tap on Save until the page shows the new total, measured in the page.
  const took = await page.evaluate(async () => {
    const save = [...document.querySelectorAll('button')].find((one) => one.textContent === 'Save');
    const from = performance.now();
    save.click();
    while (!document.querySelector('.spent')?.textContent.includes('€8271.50')) {
      await new Promise((done) => requestAnimationFrame(done));
    }
    document.body.getBoundingClientRect();
    return performance.now() - from;
  });
  console.log(`Followed the change in ${Math.round(took)} ms`);
  expect(took).toBeLessThan(500);
  await expect(paymentRows(page)).not.toHaveCount(0);
  await shot(page, info, 'b12-2');
});

for (const [device, width, height] of [
  ['phone', 390, 844],
  ['laptop', 1280, 800],
]) {
  test(`balances: the new parts look like the design on a ${device}`, async ({ page }, info) => {
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const box = (name) => page.getByRole('heading', { level: 2, name }).boundingBox();
    await page.setViewportSize({ width, height });
    await startTrip(page);
    await expect(nothing(page)).toBeVisible();
    await fits();
    await shot(page, info, `b13-${device}-1`);
    await addDesignCosts(page);
    await expect(page.locator('.balance.owes').first()).toHaveCSS('color', 'rgb(180, 69, 44)');
    await expect(page.locator('.balance.gets-back')).toHaveCSS('color', 'rgb(15, 107, 92)');
    await expect(page.locator('.balance-amount').first()).toHaveCSS('font-variant-numeric', 'tabular-nums');
    const [costs, settleUp, balances] = [await box('Costs'), await box('To settle up'), await box('Balances')];
    expect(balances.y).toBeGreaterThan(settleUp.y);
    if (device === 'laptop') {
      expect(settleUp.x).toBeGreaterThan(costs.x + 300);
      expect(balances.x).toBeCloseTo(settleUp.x, 0);
    } else {
      expect(settleUp.x).toBeCloseTo(costs.x, 0);
      expect(settleUp.y).toBeGreaterThan(costs.y);
    }
    await fits();
    await shot(page, info, `b13-${device}-2`);
  });
}
