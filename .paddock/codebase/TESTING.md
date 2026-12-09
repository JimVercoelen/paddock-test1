# Testing Patterns

**Analysis Date:** 2026-12-09

## Unit
- Vitest (`vitest.config.js:3`)
- `npm test`
- Files: `src/**/*.test.js`, next to the code
- Pattern: `test()` and `expect()` imported from `vitest` (`src/store.test.js:1`)

## Integration
None.

## Browser (e2e)
- Playwright (`playwright.config.js`)
- `npx playwright install chromium` once, then `npm run test:e2e`
- Files: `tests/e2e/*.spec.js`
- Starts the server itself, or reuses one already on port 5173 (`playwright.config.js:6`)
- Pages are opened relative to the base URL: `page.goto('/')` (`tests/e2e/page.spec.js:4`)

## CI
No CI.

## Screen checks
- Install: `npm install`, `npx playwright install chromium`
- Start: `npm start`, then open http://localhost:5173
- Sign in: none
- Test data: start trips in the app with invented names; they are saved in the browser's `localStorage` under `trips.v1` (`src/store.js:2`), so a fresh browser profile starts empty

## What's missing
- No CI: tests only run when someone runs them.
- No tests for the server (`server.mjs`).
- No coverage tool.
