import { expect, test } from '@playwright/test';

test('the page opens', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Starter');
});
