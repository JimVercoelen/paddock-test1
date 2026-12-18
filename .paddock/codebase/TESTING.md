# Testing Patterns

**Analysis Date:** 2026-12-19

**CI:** No CI.

## Unit

- Vitest (`vitest.config.js:3`), files `src/**/*.test.js`, beside the code
- Run: `npm test`
- Style: top-level `test()` with `expect`, imported from `vitest` (`src/greeting.test.js`)

**Related:** `npx vitest related --run <files>`

## Integration

- None

## E2E (browser)

- Playwright (`playwright.config.js`), files `tests/e2e/*.spec.js`
- Once: `npx playwright install chromium`
- Run: `npm run test:e2e` (starts `server.mjs` itself, or reuses one on port 5173: `playwright.config.js:6`)

## Browser tests by area

- Page · index.html, src, server.mjs · tests/e2e/page.spec.js

## Screen checks

```bash
npm install
npx playwright install chromium   # once
npm start                         # http://localhost:5173
```

- Sign-in: none
- Test data: none needed (the page stores nothing)

## What's missing

- No CI, coverage or integration tests
- `server.mjs` has no unit test

---

*Testing analysis: 2026-12-19*
