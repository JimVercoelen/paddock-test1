import { expect, test } from '@playwright/test';

test('the page starts and shows the empty trip list', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Trips');
  await expect(page.getByRole('heading', { level: 1, name: 'Trips' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'No trips yet' })).toBeVisible();
  await expect(page.getByText('Saved on this phone only.')).toBeVisible();
});
