# Testing Patterns

**Analysis Date:** 2026-12-01

## Test Types

| Layer | Tool | Tests | Command |
|-------|------|-------|---------|
| Unit | `node:test` + `node:assert/strict` | `test/rides.test.js`, `test/app.test.js` | `npm test` |
| Integration | None | None | None |
| Checks through the screens | None | None | None |

## Patterns

- One `describe` per area (validate, addRide, sortRides, …); fixed ids and times are passed to `addRide` through `options.makeId` / `options.now`.
- Storage is faked with a small in-memory object (`getItem` / `setItem`).
- The browser path is checked by running `rides.js` in a `vm` context with a `window` and no `module`.
- The page code (`app.js`) is tested through `start(options)` with a small fake document built from `index.html`'s ids, a storage double and a fake `confirm`; a "reload" is a second `start` on the same storage.

## CI

No CI (no `.github/workflows/`).

## What's missing

- Checks through the screens: no tool yet (add Playwright once there is a page).
- CI: nothing runs on pull requests.

---

*Testing analysis: 2026-12-01 (updated by RIDE-2)*
