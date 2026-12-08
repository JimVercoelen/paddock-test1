# Testing Patterns

**Analysis Date:** 2026-12-08

## Unit
- Framework: Node built-in `node:test` with `node:assert/strict`, no extra packages
- Command: `npm test` (runs `node --test "test/*.test.js"`)
- `test/trip.test.js`: every function in `js/trip.js` (validation, amounts, costs, `splitCost`, `balances`, `settleUp`)
- Storage is faked with an in-memory object (`memory()` helper, `test/trip.test.js:9`)
- Test data is invented (Sam, Alex, Kim, Lee)

## Integration
- `test/trip-flow.test.js`: a whole trip from start to settle up through the same functions the screens call, with hand-worked sums in comments
- Also reads `css/style.css` and `index.html` as text to check: tappable height at least 44, phone width, no `nowrap`

## E2E
- None. No browser tests.

## CI
- `.github/workflows/pages.yml` job `test` runs `npm test` on Node 22 for every pull request and push to `main`; publish waits for it

## Screen checks
- Start: `python3 -m http.server 8080 --bind 127.0.0.1` in the repo root, open http://127.0.0.1:8080 (`.paddock/RUNNING.md`)
- Sign-in: none
- Test data: type a trip name and 3 to 8 invented names in the form, then add costs by hand; or set `localStorage['trips.trip']` to a trip JSON of shape `{version:1,name,people:[{id,name}],costs:[{id,what,cents,paidBy,joined}]}`
- Only against localhost; no keys or database involved
- Clear site data to start over

## What's missing
- No tests for `js/app.js` (screens, focus, multi-tab sync): no browser test tool. Suggested one-off: add Playwright.
- No coverage measurement.

---
*Testing analysis: 2026-12-08*
