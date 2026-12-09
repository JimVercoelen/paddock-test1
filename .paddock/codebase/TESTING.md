# Testing Patterns

**Analysis Date:** 2026-12-09

## Unit
- Vitest, `npm test`
- Files: `src/**/*.test.js` (`vitest.config.js:3`)
- Pattern: `test()` and `expect()` imported from `vitest` (`src/greeting.test.js:1`)

## Integration
- None

## End to end
- Playwright, `npm run test:e2e` (once: `npx playwright install chromium`)
- Files: `tests/e2e/*.spec.js` (`playwright.config.js:4`)
- Starts `node server.mjs` itself, or reuses one already on port 5173 (`playwright.config.js:6`)

## CI
No CI.

## Screen checks
- Start: `npm install`, then `npm start`: http://localhost:5173
- Sign in: none needed
- Test data: none needed, the app stores nothing
- Run: `npx playwright install chromium` once, then `npm run test:e2e`

## What's missing
- No CI: tests only run when someone runs them
- No test for the server (`server.mjs`)

---

*Testing analysis: 2026-12-09*
