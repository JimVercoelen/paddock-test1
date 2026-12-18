# Testing Patterns

**Analysis Date:** 2026-12-18

No CI: tests run locally only.

## Unit

- Vitest `^5.1.2`, config `vitest.config.js` (only `src/**/*.test.js`)
- Run: `npm test`
- **Related:** `npx vitest related --run <files>`
- Files sit beside the code: `src/greeting.test.js`
- Pattern: `test()` and `expect` imported from `vitest`, no globals, no mocks or fixtures

## Integration

- None

## Browser (e2e)

- Playwright `1.65.1`, config `playwright.config.js`
- Run: `npm run test:e2e` (once first: `npx playwright install chromium`)
- Files: `tests/e2e/*.spec.js`
- Starts `node server.mjs` itself, or reuses one on port 5173 (`playwright.config.js:6`)
- Pattern: `page.goto('/')`, then `expect(page)` (`tests/e2e/page.spec.js:3-6`)

## Browser tests by area

- Page · index.html, src, server.mjs · tests/e2e/page.spec.js

## Screen checks

```bash
npm install
npm start          # http://localhost:5173
```

- Sign-in: none
- Test data: none (the app stores nothing)
- The page is empty; only the title "Starter" shows

## What's missing

- No CI
- No integration tests; `server.mjs` has no direct tests
- No coverage setup
