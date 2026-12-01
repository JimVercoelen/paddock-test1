// Shared helpers for the browser checks: open the page from disk, fill the form, read the list.
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const PAGE_URL = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const SCREENS = path.join(__dirname, '..', 'test-results', 'screens');

/** Opens the page with empty storage and collects script errors and requests. */
async function openPage(page) {
  const problems = { errors: [], requests: [] };
  page.on('pageerror', (error) => problems.errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') problems.errors.push(message.text()); });
  page.on('request', (request) => problems.requests.push(request.url()));
  await page.goto(PAGE_URL);
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  return problems;
}

/** A full-page screenshot named after the test's prefix (the part before ':') and the step. */
async function snap(page, testInfo, step) {
  const name = testInfo.title.split(':')[0].replace(/\W+/g, '-') + '-' + step + '.png';
  await page.screenshot({ path: path.join(SCREENS, name), fullPage: true });
}

async function addRide(page, { date, km, note }) {
  if (date !== undefined) await page.fill('#ride-date', date);
  await page.fill('#ride-km', String(km));
  if (note !== undefined) await page.fill('#ride-note', note);
  await page.click('button[type="submit"]');
}

const rows = (page) => page.locator('#ride-list li');
const total = (page) => page.locator('#total-km');
const saved = (page) => page.evaluate(() => window.localStorage.getItem('ride-log.rides'));

module.exports = { PAGE_URL, SCREENS, openPage, snap, addRide, rows, total, saved };
