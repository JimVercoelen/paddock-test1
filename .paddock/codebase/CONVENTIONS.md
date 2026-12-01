# Coding Conventions

**Analysis Date:** 2026-12-01

## Naming Patterns

**Files:**
- Lowercase, one word per runtime file (`rides.js`, `app.js`); tests `*.test.js` / `*.spec.js`

**Functions:**
- camelCase verbs: `parseRideInput`, `sortRides`, `renderRow`, `showBanner` (`rides.js`, `app.js`)

**Variables:**
- camelCase; constants in UPPER_SNAKE: `STORAGE_KEY`, `NOTE_MAX` (`rides.js:11`), `COPY`, `FIELDS` (`app.js:14`, `app.js:39`)

**Error codes:**
- snake_case strings: `required`, `invalid`, `not_positive`, `too_long` (`rides.js:67`)

## Code Style

**Formatting:**
- No formatter configured. Follow the files: 2-space indent, single quotes, semicolons, no trailing commas

**Linting:**
- None configured

**Browser code is ES5:**
- `var`, `function`, IIFE with `'use strict'` in `rides.js` and `app.js`; no arrow functions, `let`/`const`, modules or classes
- Node test code may use `const`, arrow functions and destructuring (`test/rides.test.js`, `e2e/*.js`)

## Module Design

**Exports:**
- `rides.js` exports one object `RideLog` (`rides.js:172`): `module.exports` in Node, `window.RideLog` in the browser
- `app.js` exports nothing; everything is private to its IIFE
- `e2e/helpers.js` uses `module.exports = { ... }`

**Barrel files:** none

## Patterns to follow

- Keep `rides.js` pure: no DOM, no `require`, storage passed in (tested by `test/rides.test.js:343`)
- Return result objects instead of throwing: `{ ok: true, ride }` / `{ ok: false, errors }` (`rides.js:89`), `{ ok, error }` from `saveRides` (`rides.js:163`)
- Return new arrays; never mutate inputs (`sortRides`, `removeRide`)
- All user-facing text lives in `COPY` in `app.js:14`; `rides.js` returns codes, the UI maps them to words
- Render with `createElement` + `textContent`; never `innerHTML` with data
- Before a save, reload from storage and apply the change to that (`app.js:214`, `app.js:262`)
- Date logic uses local time for "today" (`todayISO`, `rides.js:36`) and ISO `YYYY-MM-DD` strings for stored dates
- Display rounding only in `formatKm` (`rides.js:130`); store the number as entered

## Comments

**When to Comment:**
- A short header comment per file stating what it owns (`rides.js:1`, `app.js:1`, `style.css:1`)
- One-line comments above functions that explain the rule, not the code (`rides.js:114`, `app.js:239`)

**JSDoc/TSDoc:**
- Not used. Document return shapes in a block comment as in `rides.js:63`.

## Accessibility

- Every input has a `<label>`; errors use `aria-describedby` and `aria-invalid` (`index.html:27`, `app.js:157`)
- Focus moves to the first failing field, to km after an add, and to the next row after a delete
- Tap targets at least 44px (Delete 36px), checked by `e2e/layout.spec.js:37`

## Commits and branches

- Ticket key first in commit and PR titles: `RIDE-4 Add, list and total rides (#2)`
- Feature work merges into a `release/<name>` branch, which merges to `main` by PR (`release/ride`)

---

*Convention analysis: 2026-12-01*
