# Codebase Concerns

**Analysis Date:** 2026-12-01

## Tech Debt

**No lint or format check:**
- Issue: style is kept by hand; nothing stops `let`/arrow functions creeping into the ES5 browser scripts
- Files: `rides.js`, `app.js`, `package.json`
- Impact: low today (two small files); grows with the code
- Fix approach: add ESLint with an ES5 env for the browser files and run it in `.github/workflows/ci.yml`

## Known Bugs

- None found.

## Security Considerations

**Free-text notes:**
- Risk: HTML injection if rows were ever built with `innerHTML`
- Files: `app.js:101`
- Current mitigation: `textContent` only, e2e check at `e2e/rides.spec.js:123`
- Recommendations: keep it; no third-party scripts are loaded

## Fragile Areas

**Storage format `rideLog.rides.v1`:**
- Files: `rides.js:11`, `rides.js:105`
- Why fragile: `loadRides` silently drops any entry that fails `isValidRide`; changing the ride shape without a new key or migration loses data
- Safe modification: add a new versioned key and migrate from v1 in `loadRides`; test it in `test/rides.test.js`
- Test coverage: good for the current shape

**Delete when storage refuses:**
- Files: `app.js:264`
- Why fragile: the ride stays listed but no message is shown (unlike the add path's banner)
- Safe modification: reuse `showBanner` with delete copy if this matters
- Test coverage: `e2e/delete.spec.js:136`

## Scaling Limits

**localStorage:**
- Current capacity: about 5 MB per origin, thousands of rides
- Limit: quota errors become the save-failed banner
- Scaling path: export/import or a backend; neither exists

## Missing Critical Features

**No backup, sync or export:**
- Problem: rides live in one browser on one device; clearing site data deletes them (README)
- Blocks: moving to another device

## Test Coverage Gaps

- `app.js` has no unit tests (by design: covered by e2e only). Priority: Low.

---

*Concerns audit: 2026-12-01*
