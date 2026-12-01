# Ride log

A tiny web page to log motorcycle rides: add a ride (date, distance in km, an optional note), see your rides newest first with the total distance, and delete a ride.

Plain HTML, CSS and JavaScript. No build step, no server, no dependencies.

## Open the page

Double-click `index.html`, or serve the folder from any static host (for example GitHub Pages).

## Where your rides are kept

Rides are stored in your browser (localStorage, key `rideLog.rides.v1`). That means:

- they stay on this device and in this browser only; there is no sync or export;
- the page opened from a file and the same page on a website keep separate lists;
- clearing the browser's site data deletes them;
- private windows may block storage, in which case the page says it couldn't save the ride.

## Code

- `rides.js`: the logic (validation, sorting, total, delete, load and save). No DOM code; storage is passed in. Works as a classic browser script (`window.RideLog`) and in Node (`require('./rides.js')`).
- `index.html`, `style.css`, `app.js`: the page. `app.js` reads the form, calls `rides.js`, renders the total and the list, and shows the error messages. Both scripts are classic scripts (no modules), so the page works when opened from a file.

## Run the tests

Needs Node 20 or newer.

```sh
npm test
```

This runs the unit tests in `test/` with Node's built-in test runner.

The end-to-end tests in `e2e/` use Playwright (a dev dependency) and open `index.html` from disk in Chromium:

```sh
npm install
npx playwright install chromium
npm run test:e2e
```

CI runs both on every pull request.
