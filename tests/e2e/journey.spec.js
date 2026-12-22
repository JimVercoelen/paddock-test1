import { expect, test } from '@playwright/test';
import {
  FRIENDS,
  TRIP,
  addCost,
  balanceRows,
  button,
  costRows,
  fillCost,
  fillTrip,
  heading,
  names,
  paymentRows,
  person,
  shot,
} from './helpers.js';

// One weekend, start to finish: each step goes on from where the last one ended.
test('a trip from setting it up to settling it', async ({ page, context, browser, baseURL }, info) => {
  await test.step('a trip has a name, its dates and the people going', async () => {
    await page.goto('/');
    await expect(heading(page, 'Start a trip')).toBeVisible();
    await shot(page, info, 'j1-1');
    await fillTrip(page, TRIP);
    await shot(page, info, 'j1-2');
    await button(page, 'Start trip').click();
    await expect(heading(page, TRIP.name)).toBeVisible();
    await expect(page.getByText('Fri 11 – Sun 13 Dec 2026')).toBeVisible();
    await expect(names(page)).toHaveText(FRIENDS);
    await shot(page, info, 'j1-3');
  });

  await test.step('anyone adds a cost: what, amount, who paid and who joined', async () => {
    await addCost(page, { what: 'Groceries', amount: '86.40', paidBy: 'Sam' });
    await shot(page, info, 'j2-1');
    await addCost(page, { what: 'Kayak rental', amount: '45.00', paidBy: 'Sam', without: ['Daan'] });
    await expect(costRows(page)).toHaveText([
      /Groceries\s*Sam paid · everyone\s*€86\.40/,
      /Kayak rental\s*Sam paid · Sam, Noor, Lotte\s*€45\.00/,
    ]);
    await shot(page, info, 'j2-2');
  });

  await test.step('a cost is split equally among the people who joined it', async () => {
    // Groceries four ways (€21.60), the kayak three ways (€15.00) without Daan.
    await expect(balanceRows(page)).toHaveText([
      /Sam\s*Paid €131\.40 · share €36\.60/,
      /Noor\s*Paid €0\.00 · share €36\.60/,
      /Lotte\s*Paid €0\.00 · share €36\.60/,
      /Daan\s*Paid €0\.00 · share €21\.60/,
    ]);
    await shot(page, info, 'j3-1');
  });

  await test.step('a cost can be changed or removed', async () => {
    await costRows(page).filter({ hasText: 'Kayak rental' }).getByRole('button').click();
    await fillCost(page, { what: 'Canoe rental', amount: '60' });
    await shot(page, info, 'j4-1');
    await button(page, 'Save').click();
    await expect(costRows(page).filter({ hasText: 'Canoe rental' })).toContainText('€60.00');
    await shot(page, info, 'j4-2');
    await addCost(page, { what: 'Snacks', amount: '8', paidBy: 'Noor' });
    await shot(page, info, 'j4-3');
    await costRows(page).filter({ hasText: 'Snacks' }).getByRole('button').click();
    await button(page, 'Remove cost').click();
    const question = page.getByRole('dialog', { name: 'Remove Snacks?' });
    await expect(question).toBeVisible();
    await shot(page, info, 'j4-4');
    await question.getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(costRows(page)).toHaveText([/Groceries.*€86\.40/, /Canoe rental.*€60\.00/]);
    await shot(page, info, 'j4-5');
  });

  await test.step("name, dates and people can change, but a person in a cost can't be removed", async () => {
    await button(page, 'Change trip').click();
    await page.getByLabel('Trip name').fill('Eifel weekend');
    await page.getByLabel('From').fill('2026-12-18');
    await page.getByLabel('Until').fill('2026-12-20');
    await button(page, 'Add a person').click();
    await person(page, 5).fill('Mila');
    await page.locator('h1').click();
    await shot(page, info, 'j5-1');
    await button(page, 'Save').click();
    await expect(heading(page, 'Eifel weekend')).toBeVisible();
    await expect(page.getByText('Fri 18 – Sun 20 Dec 2026')).toBeVisible();
    await expect(names(page)).toHaveText([...FRIENDS, 'Mila']);
    await shot(page, info, 'j5-2');
    await button(page, 'Change trip').click();
    // Everyone but Mila is in a cost.
    for (const friend of FRIENDS) await expect(button(page, `Remove ${friend}`)).toBeDisabled();
    await expect(button(page, 'Remove Mila')).toBeEnabled();
    await shot(page, info, 'j5-3');
    await button(page, 'Remove Mila').click();
    await button(page, 'Save').click();
    await expect(names(page)).toHaveText(FRIENDS);
    await shot(page, info, 'j5-4');
  });

  await test.step('each person sees their balance: what they paid minus their share', async () => {
    await addCost(page, { what: 'Fuel', amount: '63', paidBy: 'Noor' });
    await expect(balanceRows(page)).toHaveText([
      /Sam\s*Paid €146\.40 · share €57\.35\s*\+€89\.05\s*gets back/,
      /Noor\s*Paid €63\.00 · share €57\.35\s*\+€5\.65\s*gets back/,
      /Lotte\s*Paid €0\.00 · share €57\.35\s*−€57\.35\s*owes/,
      /Daan\s*Paid €0\.00 · share €37\.35\s*−€37\.35\s*owes/,
    ]);
    await shot(page, info, 'j6-1');
  });

  const payments = [/Lotte pays Sam\s*€57\.35/, /Daan pays Sam\s*€31\.70/, /Daan pays Noor\s*€5\.65/];

  await test.step('the page lists the fewest payments that settle everything', async () => {
    await expect(paymentRows(page)).toHaveText(payments);
    await expect(page.getByText('3 payments settle everything.')).toBeVisible();
    await shot(page, info, 'j7-1');
  });

  await test.step('the trip stays in the browser it was made in, with no account', async () => {
    await page.reload();
    await expect(heading(page, 'Eifel weekend')).toBeVisible();
    await expect(paymentRows(page)).toHaveText(payments);
    await shot(page, info, 'j8-1');
    await page.close();
    const again = await context.newPage();
    await again.goto('/');
    await expect(heading(again, 'Eifel weekend')).toBeVisible();
    await expect(costRows(again)).toHaveCount(3);
    await shot(again, info, 'j8-2');
    // Another browser knows nothing of the trip.
    const elsewhere = await browser.newContext({ baseURL });
    const stranger = await elsewhere.newPage();
    await stranger.goto('/');
    await expect(heading(stranger, 'Start a trip')).toBeVisible();
    await shot(stranger, info, 'j8-3');
    await elsewhere.close();
  });
});
