# Testing Patterns

**Analysis Date:** 2026-12-10

No CI: tests only run by hand.

## Unit (Vitest)

- Run: `npm test`
- Files: `src/**/*.test.js`, next to the code (`vitest.config.js:3`)

```js
import { expect, test } from 'vitest';
import { greeting } from './greeting.js';

test('greeting returns the name', () => {
  expect(greeting('Starter')).toBe('Starter');
});
```

## Integration

- None

## Browser (Playwright)

- Once: `npx playwright install chromium`
- Run: `npm run test:e2e`
- Files: `tests/e2e/*.spec.js`
- Starts the server itself, or reuses one already on port 5173 (`playwright.config.js:6`)
- Example: `tests/e2e/page.spec.js:3`

## Screen checks

1. `npm install`
2. `npx playwright install chromium` (once)
3. `npm start`, then open http://localhost:5173
- Sign-in: none
- Test data: none needed, nothing is stored
- Automated: `npm run test:e2e`

## What's missing

- No CI
- No integration tests; `server.mjs` is only exercised by the one browser test

---

*Testing analysis: 2026-12-10*
