# Ride log

A tiny, private ride log: add rides (date, distance in km, an optional note), see them newest first with the total distance, and delete one when needed. Rides stay in your browser's localStorage; there is no account, server or build step.

## Open the page

Open `index.html` in a browser: double-click it, or drag it onto a browser window. It runs straight from disk (`file://`), no server needed. Any static host works too.

If the browser can't save (private mode, storage turned off or full), the page still works for that visit and shows "Rides can't be saved in this browser".

## Run the tests

Needs Node.js 18 or newer; there is nothing to install.

```sh
npm test
```

This runs Node's built-in test runner (`node --test`) on everything in `test/`.

### Checks in a real browser

The page is also checked in a headless Chromium with [Playwright](https://playwright.dev), opened straight from disk like a visitor would. These need Node.js 20 or newer and a one-time install:

```sh
npm install
npx playwright install chromium
npm run test:browser
```

The checks live in `e2e/`. Screenshots of each step land in `test-results/screens/` and an HTML report in `test-results/report/` (not committed).

## Files

| File | What it is |
|---|---|
| `index.html` | The page: form, error line, total and ride list |
| `styles.css` | The page's styles |
| `app.js` | The page code: reads the form, asks before deleting, saves and redraws |
| `rides.js` | The logic (check input, add, delete, sort, total, load and save), no DOM |
| `test/` | The tests (`npm test`, nothing to install) |
| `e2e/`, `playwright.config.js` | The checks in a real browser (`npm run test:browser`) |
