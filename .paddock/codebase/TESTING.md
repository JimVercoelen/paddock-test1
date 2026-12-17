# Testing Patterns

**Analysis Date:** 2026-12-17

## Unit tests
- Vitest `^5.1.2`, config `vitest.config.js` (includes `src/**/*.test.js`).
- Run: `npm test` (`vitest run`).
- Files: beside the code, `src/<name>.test.js`. Pattern: `test('...', () => { expect(fn(x)).toBe(y); })` (`src/greeting.test.js:4`).
- **Related:** `npx vitest related --run <changed files>`.
- No mocks or fixtures in use.

## Browser tests
- Playwright 1.65.1, config `playwright.config.js`: `testDir ./tests/e2e`, `baseURL http://localhost:5173`, starts `node server.mjs` itself (reuses a running one).
- Run: `npm run test:e2e` (first time `npx playwright install chromium`).
- Pattern: `page.goto('/')`, then `expect(page).toHaveTitle('Starter')` (`tests/e2e/page.spec.js:3`).

## Browser tests by area
- Page load · `index.html`, `src/main.js`, `server.mjs` · `tests/e2e/page.spec.js`

## Screen checks
- Start: `npm install`, `npm start` (http://localhost:5173).
- Sign-in: none, the app has no accounts.
- Test data: none needed.
- Local only, no keys.

## CI
No CI (no workflow files).

## What's missing
- No CI.
- No coverage tooling.
- Only one trivial test per layer; the page renders nothing visible yet, so there are no screen content checks.
- No lockfile, so installs are not reproducible.

---

*Testing analysis: 2026-12-17*
