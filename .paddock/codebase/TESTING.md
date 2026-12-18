# Testing Patterns

**Analysis Date:** 2026-12-18

## Unit tests
- Vitest `^5.1.2`, config `vitest.config.js` (includes `src/**/*.test.js`)
- Run all: `npm test`
- **Related:** `npx vitest related --run <files>`
- Files beside the source: `src/greeting.test.js`
- Style: `test('...', () => { expect(...).toBe(...) })`

## Integration tests
- None.

## Browser tests
- Playwright `@playwright/test 1.65.1`, config `playwright.config.js` (`testDir: ./tests/e2e`, baseURL http://localhost:5173)
- Run: `npm run test:e2e` (starts `node server.mjs` itself, reuses a running one); first `npx playwright install chromium`
- File: `tests/e2e/page.spec.js` (the page opens with title "Starter")

## Browser tests by area
- Page · `index.html`, `src/main.js` · `tests/e2e/page.spec.js`

## Screen checks
- Start: `npm start`, then open http://localhost:5173
- No sign-in, no data, no database. Nothing to invent.

## CI
- No CI.

## What's missing
- No CI to run the tests
- No coverage setup
- Unit tests cover only `greeting`; `server.mjs` is untested

---

*Testing analysis: 2026-12-18*
