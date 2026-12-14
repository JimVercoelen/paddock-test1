# Testing Patterns

**Analysis Date:** 2026-12-14

## Unit
- Vitest `^5.1.2`, config `vitest.config.js`
- Run: `npm test`
- Files: `src/**/*.test.js`, next to the module
- Pattern: `test()` and `expect()` imported from `vitest` (`src/greeting.test.js`)

## Integration
- None.

## End to end
- Playwright `1.65.1`, config `playwright.config.js`
- Run: `npm run test:e2e` (once: `npx playwright install chromium`)
- Files: `tests/e2e/*.spec.js`
- It starts `node server.mjs` itself, or reuses one on port 5173 (`playwright.config.js:6`)

## Mocking and test data
- None yet.

## CI
- No CI.

## Screen checks
- Start: `npm install`, then `npm start`: http://localhost:5173
- Sign-in: none
- Test data: none needed (no storage)

## What's missing
- No CI: tests only run by hand
- No test of the server (`server.mjs`)
- The browser test passes even if the page script fails: the title is already in `index.html:6`

---

*Testing analysis: 2026-12-14*
