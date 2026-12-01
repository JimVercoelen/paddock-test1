# Testing Patterns

**Analysis Date:** 2026-12-01

## Test Types

| Layer | Tool | Tests | Command |
|-------|------|-------|---------|
| Unit | `node:test` + `node:assert/strict` | `test/rides.test.js`, `test/app.test.js` | `npm test` |
| Integration | None | None | None |
| Checks through the screens | Playwright (`@playwright/test`, Chromium, headless) | `e2e/ride-log.spec.js` | `npm run test:browser` |

## Patterns

- One `describe` per area (validate, addRide, sortRides, …); fixed ids and times are passed to `addRide` through `options.makeId` / `options.now`.
- Storage is faked with a small in-memory object (`getItem` / `setItem`).
- The browser path is checked by running `rides.js` in a `vm` context with a `window` and no `module`.
- The page code (`app.js`) is tested through `start(options)` with a small fake document built from `index.html`'s ids, a storage double and a fake `confirm`; a "reload" is a second `start` on the same storage.

- The browser checks open `index.html` from disk (`file://`, no server), start each test from empty localStorage, answer `confirm` through Playwright's dialog handler, and save a screenshot per step to `test-results/screens/`. Blocked storage is simulated with an init script whose `localStorage` getter throws; two tabs are two pages in one browser context.
- `npm test` stays dependency-free: `test/` may load only `node:` built-ins and repo files (checked in `test/rides.test.js`). Playwright is the only dev package.

## CI

No CI (no `.github/workflows/`).

## What's missing

- CI: nothing runs on pull requests.

---

*Testing analysis: 2026-12-01 (updated by RIDE-2)*
