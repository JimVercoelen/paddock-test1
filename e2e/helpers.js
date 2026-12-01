// Shared helpers for the Ride log e2e tests.
const path = require('path');
const { pathToFileURL } = require('url');

// index.html opened straight from disk, the way people open the page.
const PAGE_URL = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;

// Today in the test browser's time zone (playwright.config.js), as YYYY-MM-DD.
function todayISO(timeZone = 'Europe/Amsterdam') {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date());
}

function form(page) {
  return {
    date: page.getByLabel('Date'),
    km: page.getByLabel('Distance (km)'),
    note: page.getByLabel(/^Note/),
    add: page.getByRole('button', { name: 'Add ride' })
  };
}

async function addRide(page, { date, km, note }) {
  const f = form(page);
  if (date !== undefined) await f.date.fill(date);
  await f.km.fill(String(km));
  if (note !== undefined) await f.note.fill(note);
  await f.add.click();
}

module.exports = { PAGE_URL, todayISO, form, addRide };
