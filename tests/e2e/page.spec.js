import { expect, test } from '@playwright/test';

const shot = (page, name) => page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true });

const nameField = (page) => page.getByLabel('Name your trip');
const friendField = (page) => page.getByRole('textbox', { name: 'Name of a friend' });
const addButton = (page) => page.getByRole('button', { name: 'Add', exact: true });
const chips = (page) => page.getByRole('listitem').locator('span');
const title = (page) => page.getByRole('heading', { level: 1 });

const startTrip = async (page, name = 'Ardennes weekend') => {
  await page.goto('/');
  await nameField(page).fill(name);
  await page.getByRole('button', { name: 'Start the trip' }).click();
};

const addFriends = async (page, ...names) => {
  for (const name of names) {
    await friendField(page).fill(name);
    await addButton(page).click();
  }
};

test('the page opens on an empty trip that asks for a name', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Starter');
  await expect(title(page)).toHaveText('Who owes whom?');
  await expect(nameField(page)).toHaveValue('');
  await shot(page, '1-empty');
});

test('a trip gets a name that can be changed', async ({ page }) => {
  await page.goto('/');
  await nameField(page).fill('Ardennes weekend');
  await shot(page, '1-typed');
  await page.getByRole('button', { name: 'Start the trip' }).click();
  await expect(title(page)).toHaveText('Ardennes weekend');
  await shot(page, '2-started');
  await page.getByRole('button', { name: 'Rename' }).click();
  await page.getByLabel('Name of the trip').fill('Texel weekend');
  await shot(page, '3-renaming');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(title(page)).toHaveText('Texel weekend');
  await shot(page, '4-renamed');
});

test('friends are added one at a time and keep their order', async ({ page }) => {
  await startTrip(page);
  await shot(page, '1-started');
  for (const [index, name] of ['Noor', 'Bo', 'Sam'].entries()) {
    await addFriends(page, name);
    await expect(chips(page)).toHaveCount(index + 1);
    await shot(page, `${index + 2}-added`);
  }
  await expect(chips(page)).toHaveText(['Noor', 'Bo', 'Sam']);
});

test('a friend without a name or with a taken name is refused', async ({ page }) => {
  await startTrip(page);
  await addFriends(page, 'Bo');
  await shot(page, '1-one-friend');
  await addButton(page).click();
  await expect(page.getByRole('alert')).toHaveText('Type a name first.');
  await shot(page, '2-no-name');
  await addFriends(page, 'bo');
  await expect(page.getByRole('alert')).toHaveText('Bo is already in this trip. Use another name, such as Bo K.');
  await expect(chips(page)).toHaveText(['Bo']);
  await shot(page, '3-taken');
});

test('with 8 friends nobody else can be added', async ({ page }) => {
  await startTrip(page);
  await addFriends(page, 'Noor', 'Bo', 'Sam', 'Kim', 'Alex', 'Robin', 'Jules');
  await expect(friendField(page)).toBeEnabled();
  await shot(page, '1-seven');
  await addFriends(page, 'Charlie');
  await expect(friendField(page)).toBeDisabled();
  await expect(addButton(page)).toBeDisabled();
  await expect(page.getByRole('status')).toHaveText('That is everyone: a trip has at most 8 friends.');
  await shot(page, '2-eight');
});

test('with fewer than 3 friends the page says how many are needed', async ({ page }) => {
  await startTrip(page);
  const hint = page.getByRole('status');
  await expect(hint).toHaveText('Add 3 more friends. A trip has 3 to 8.');
  await shot(page, '1-none');
  await addFriends(page, 'Noor');
  await expect(hint).toHaveText('Add 2 more friends. A trip has 3 to 8.');
  await shot(page, '2-one');
  await addFriends(page, 'Bo');
  await expect(hint).toHaveText('Add 1 more friend. A trip has 3 to 8.');
  await shot(page, '3-two');
  await addFriends(page, 'Sam');
  await expect(hint).toHaveCount(0);
  await shot(page, '4-three');
});

test('a friend can be removed', async ({ page }) => {
  await startTrip(page);
  await addFriends(page, 'Noor', 'Bo', 'Sam');
  await shot(page, '1-three');
  await page.getByRole('button', { name: 'Remove Bo' }).click();
  await expect(chips(page)).toHaveText(['Noor', 'Sam']);
  await shot(page, '2-removed');
});

test('a name with < and & shows exactly as typed', async ({ page }) => {
  await startTrip(page, '<b>Sea & sand</b>');
  await expect(title(page)).toHaveText('<b>Sea & sand</b>');
  await shot(page, '1-trip');
  await addFriends(page, '<img src=x onerror=alert(1)> & Bo');
  await expect(chips(page)).toHaveText(['<img src=x onerror=alert(1)> & Bo']);
  await expect(page.locator('#app img, #app b')).toHaveCount(0);
  await shot(page, '2-friend');
});

test('the trip and its friends are still there after reopening', async ({ page, context }) => {
  await startTrip(page);
  await addFriends(page, 'Noor', 'Bo', 'Sam');
  await shot(page, '1-before');
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto('/');
  await expect(title(reopened)).toHaveText('Ardennes weekend');
  await expect(chips(reopened)).toHaveText(['Noor', 'Bo', 'Sam']);
  await shot(reopened, '2-reopened');
});

test('a kept trip that cannot be read opens as an empty trip', async ({ page }) => {
  await startTrip(page);
  await shot(page, '1-kept');
  await page.evaluate(() => localStorage.setItem('trip', '{not a trip'));
  await page.reload();
  await expect(title(page)).toHaveText('Who owes whom?');
  await expect(nameField(page)).toBeVisible();
  await shot(page, '2-empty');
});

test('starting a new trip asks first', async ({ page }) => {
  await startTrip(page);
  await addFriends(page, 'Noor', 'Bo', 'Sam');
  await shot(page, '1-trip');
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Start a new trip' }).click();
  await expect(dialog).toContainText("Ardennes weekend and its 3 friends will be gone for good. You can't get them back.");
  await shot(page, '2-warning');
  await dialog.getByRole('button', { name: 'Keep this trip' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(chips(page)).toHaveText(['Noor', 'Bo', 'Sam']);
  await shot(page, '3-kept');
  await page.getByRole('button', { name: 'Start a new trip' }).click();
  await dialog.getByRole('button', { name: 'Erase and start new' }).click();
  await expect(nameField(page)).toHaveValue('');
  await shot(page, '4-erased');
  await page.reload();
  await expect(title(page)).toHaveText('Who owes whom?');
  await shot(page, '5-reopened');
});
