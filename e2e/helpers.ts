/** Shared steps for the checks through the screens. */
import { expect, type Page, type TestInfo } from '@playwright/test';

export const tab = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name, exact: true }).click();

export const currentTab = (page: Page) =>
  page.getByRole('navigation', { name: 'Screens' }).locator('[aria-current="page"]');

const chips = (page: Page, group: string) => page.getByRole('group', { name: group });

/** The rows of a card list, each as read aloud (badges are hidden from that), one space between parts. */
export function rowTexts(page: Page, list: string): Promise<string[]> {
  return page
    .getByRole('list', { name: list })
    .getByRole('listitem')
    .evaluateAll((els) =>
      els.map((el) => {
        const c = el.cloneNode(true) as HTMLElement;
        c.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
        c.querySelectorAll('span').forEach((n) => n.append(' '));
        return (c.textContent ?? '').replace(/\s+/g, ' ').trim();
      }),
    );
}

/** Opens the page with nothing saved in this browser. */
export async function openEmpty(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

export async function addFriend(page: Page, name: string) {
  await page.getByLabel('Add a friend').fill(name);
  await page.getByRole('button', { name: 'Add friend' }).click();
}

export type CostInput = { what: string; amount: string; paidBy: string; joined: string[] | 'everyone' };

/** Fills the open cost form: who joined starts as everyone, so it is cleared first when only some joined. */
export async function fillCost(page: Page, cost: CostInput) {
  await page.getByLabel('What was it for?').fill(cost.what);
  await page.getByLabel('Amount in euro').fill(cost.amount);
  await chips(page, 'Who paid?').getByRole('button', { name: cost.paidBy, exact: true }).click();
  if (cost.joined !== 'everyone') {
    const clear = page.getByRole('button', { name: 'Clear all' });
    if (await clear.isVisible()) await clear.click();
    const joined = chips(page, 'Who joined?');
    for (const name of cost.joined) await joined.getByRole('button', { name, exact: true }).click();
  }
}

export async function addCost(page: Page, cost: CostInput) {
  await page.getByRole('button', { name: 'Add cost' }).click();
  await fillCost(page, cost);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: `Fix ${cost.what}` })).toBeVisible();
}

/** A full-page screenshot, kept with the test's report. */
export async function shot(page: Page, info: TestInfo, name: string) {
  const path = info.outputPath(`${name}.png`);
  await page.screenshot({ path, fullPage: true });
  await info.attach(name, { path, contentType: 'image/png' });
}
