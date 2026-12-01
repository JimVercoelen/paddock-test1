// RIDE-4 acceptance criterion 6: the layout of the desktop and phone mockups (RIDE-2).
const { test, expect } = require('@playwright/test');
const { PAGE_URL, form, addRide } = require('./helpers');

async function box(locator) {
  const b = await locator.boundingBox();
  if (!b) throw new Error('not visible');
  return b;
}

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('6. one centred column of at most 640px, date and distance side by side', async ({ page }) => {
    await page.goto(PAGE_URL);
    const main = await box(page.locator('main'));
    expect(main.width).toBeLessThanOrEqual(640);
    expect(Math.abs(main.x + main.width / 2 - 640)).toBeLessThanOrEqual(1);

    const f = form(page);
    const date = await box(f.date);
    const km = await box(f.km);
    expect(Math.abs(date.y - km.y)).toBeLessThanOrEqual(1);
    expect(km.x).toBeGreaterThan(date.x + date.width - 1);

    // Total card, then the form, then the list, in that order.
    const totalCard = await box(page.locator('section.total'));
    const formCard = await box(page.locator('#ride-form'));
    const list = await box(page.locator('#empty-state'));
    expect(totalCard.y).toBeLessThan(formCard.y);
    expect(formCard.y).toBeLessThan(list.y);

    // Green total card.
    await expect(page.locator('section.total')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  });

  test('6. tap targets are at least 44px tall', async ({ page }) => {
    await page.goto(PAGE_URL);
    const f = form(page);
    for (const l of [f.date, f.km, f.note, f.add]) {
      expect((await box(l)).height).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('6. fields stack, the button is full width and nothing scrolls sideways', async ({ page }) => {
    await page.goto(PAGE_URL);
    const f = form(page);
    const date = await box(f.date);
    const km = await box(f.km);
    expect(km.y).toBeGreaterThan(date.y + date.height - 1);
    expect(Math.abs(km.width - date.width)).toBeLessThanOrEqual(1);

    const button = await box(f.add);
    const note = await box(f.note);
    expect(Math.abs(button.width - note.width)).toBeLessThanOrEqual(1);
    expect(button.height).toBeGreaterThanOrEqual(44);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('6. ride rows put the date above the km', async ({ page }) => {
    await page.goto(PAGE_URL);
    await addRide(page, { date: '2026-11-29', km: '79.85', note: 'Long note about a windy loop around the lake' });
    const row = page.locator('#ride-list li.ride').first();
    const date = await box(row.locator('.date'));
    const km = await box(row.locator('.km'));
    expect(km.y).toBeGreaterThanOrEqual(date.y + date.height - 1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
