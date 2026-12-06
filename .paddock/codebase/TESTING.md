# Testing Patterns

**Analysis Date:** 2026-12-06

## Test layers

| Layer | Framework | Command | Files |
|-------|-----------|---------|-------|
| Unit | Vitest 5 with jsdom | `npm test` (`npm run test:watch` keeps watching) | `src/**/*.test.ts`, next to the file they test |
| Integration | None | None | None |
| Screen checks | None | None | None |

## What the tests cover

- `src/money.test.ts`: `formatEuro` (two decimals, thousands, minus sign, refuses non-whole cents).
- `src/storage.test.ts`: save and load one trip; missing, broken JSON, wrong shape and blocked storage all load as `null`; `askToKeepData` (asks once, already kept, browser says no, can't ask, asking fails). `isTrip` is covered through it.
- `src/frame.test.ts`: page frame (title, content, back link, main button, disabled button, text never treated as markup).

## Style

- `describe` per module, `it` names in plain words ("starts fresh when ...").
- Pass a fake `Storage` / `StorageManager` as the optional argument instead of patching globals; jsdom's own `localStorage` for the happy path (`localStorage.clear()` in `beforeEach`).
- Invented test data only (Sam, Lou, Ada; amounts in cents).

## CI

- `.github/workflows/test.yml`: every pull request and every branch push except `main` runs `npm ci`, `npm run typecheck`, `npm test`, `npm run build`.
- `.github/workflows/publish.yml`: on `main`, the same checks run before the page is published to GitHub Pages.

## Screen checks

No screens yet (TRP-5, TRP-6, TRP-7 add them). No screen-check framework; TRP-8 checks the flows through the screens.

## What's missing

- No linter or formatter; `tsc --noEmit` (strict) is the only static check.
- No screen-check framework (e.g. Playwright) yet.

---

*Testing analysis: 2026-12-06*
