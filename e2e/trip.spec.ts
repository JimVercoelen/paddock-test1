/**
 * TRIP-7: the whole trip through the screens, from an empty trip to who pays whom, then reopened.
 * Scenario 1 walks through it; scenario 2 reopens the page in the same browser and finds the same trip.
 * The known amounts are the worked example trip of TRIP-5 (src/trip/settle.test.ts).
 */
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { addCost, addFriend, currentTab, fillCost, openEmpty, rowTexts, shot, tab } from './helpers';

const TRIP_NAME = 'Weekend in the Ardennes';
const FRIENDS = ['Anna', 'Ben', 'Cas', 'Dewi'];

const EXPECTED_COSTS = [
  'Cabin Paid by Anna · everyone € 400,00 € 100,00 each',
  'Dinner Paid by Ben · 3 joined € 90,00 € 30,00 each',
  'Boat Paid by Cas · 3 joined € 60,00 € 20,00 each',
];
const EXPECTED_PAYMENTS = ['Dewi pays Anna € 120,00', 'Cas pays Anna € 90,00', 'Ben pays Anna € 60,00'];
const EXPECTED_BALANCES = ['Anna Gets back € 270,00', 'Ben Owes € 60,00', 'Cas Owes € 90,00', 'Dewi Owes € 120,00'];

test.describe.serial('The whole trip', () => {
  let context: BrowserContext;
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('Scenario 1: from an empty trip to who pays whom', async ({}, info) => {
    await test.step('An empty trip opens on Trip', async () => {
      await openEmpty(page);
      await expect(currentTab(page)).toHaveText('Trip');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('New trip');
      await expect(page.getByRole('button', { name: 'Start trip' })).toBeDisabled();
      await shot(page, info, '01-empty-trip');
    });

    await test.step('Name the trip and add the friends', async () => {
      await page.getByLabel('Trip name').fill(TRIP_NAME);
      for (const name of FRIENDS) await addFriend(page, name);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(TRIP_NAME);
      await expect(page.getByText(`Friends (${FRIENDS.length} of 8)`)).toBeVisible();
      await expect(page.getByText('Kept on this device only.')).toBeVisible();
      await shot(page, info, '02-trip-filled');
    });

    await test.step('Start the trip: it moves on to Costs', async () => {
      await page.getByRole('button', { name: 'Start trip' }).click();
      await expect(currentTab(page)).toHaveText('Costs');
      await expect(page.getByText('No costs yet')).toBeVisible();
      await shot(page, info, '03-no-costs-yet');
    });

    await test.step('Add the costs, one of them wrong at first', async () => {
      await addCost(page, { what: 'Cabin', amount: '400,00', paidBy: 'Anna', joined: 'everyone' });
      // Dinner goes in wrong: € 80,00 and everyone joined, while it was € 90,00 for three.
      await addCost(page, { what: 'Dinner', amount: '80,00', paidBy: 'Ben', joined: 'everyone' });
      await addCost(page, { what: 'Boat', amount: '60,00', paidBy: 'Cas', joined: ['Ben', 'Cas', 'Dewi'] });
      await expect(page.getByRole('button', { name: 'Fix Dinner' })).toContainText('€ 80,00');
      await shot(page, info, '04-costs-before-fix');
    });

    await test.step('Fix the dinner', async () => {
      await page.getByRole('button', { name: 'Fix Dinner' }).click();
      await expect(page.getByRole('heading', { name: 'Fix cost' })).toBeVisible();
      await expect(page.getByLabel('What was it for?')).toHaveValue('Dinner');
      await fillCost(page, { what: 'Dinner', amount: '90,00', paidBy: 'Ben', joined: ['Anna', 'Ben', 'Cas'] });
      await expect(page.getByText('Split: € 30,00 each')).toBeVisible();
      await shot(page, info, '05-fix-dinner');
      await page.getByRole('button', { name: 'Save' }).click();
      expect(await rowTexts(page, 'Costs')).toEqual(EXPECTED_COSTS);
      await shot(page, info, '06-costs-after-fix');
    });

    await test.step('Settle up shows who pays whom, then the balances', async () => {
      await tab(page, 'Settle up');
      expect(await rowTexts(page, 'Who pays whom')).toEqual(EXPECTED_PAYMENTS);
      expect(await rowTexts(page, 'Balances')).toEqual(EXPECTED_BALANCES);
      await shot(page, info, '07-settle-up');
    });
  });

  test('Scenario 2: the trip is the same after reopening the page', async ({}, info) => {
    await page.close();
    page = await context.newPage();
    await page.goto('/');

    await test.step('It opens on Costs with the same trip and costs', async () => {
      await expect(currentTab(page)).toHaveText('Costs');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(TRIP_NAME);
      expect(await rowTexts(page, 'Costs')).toEqual(EXPECTED_COSTS);
      await shot(page, info, '08-reopened-costs');
    });

    await test.step('Trip still has the same friends', async () => {
      await tab(page, 'Trip');
      await expect(page.getByLabel('Trip name')).toHaveValue(TRIP_NAME);
      for (const name of FRIENDS) await expect(page.getByRole('button', { name: `Rename ${name}` })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Start trip' })).toHaveCount(0);
      await shot(page, info, '09-reopened-trip');
    });

    await test.step('Settle up still shows the same payments and balances', async () => {
      await tab(page, 'Settle up');
      expect(await rowTexts(page, 'Who pays whom')).toEqual(EXPECTED_PAYMENTS);
      expect(await rowTexts(page, 'Balances')).toEqual(EXPECTED_BALANCES);
      await shot(page, info, '10-reopened-settle-up');
    });
  });
});
