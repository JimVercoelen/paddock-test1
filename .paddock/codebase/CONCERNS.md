# Codebase Concerns

**Analysis Date:** 2026-12-08

## Test Coverage Gaps
**Screens:**
- Not tested: `js/app.js` (forms, focus, sheets, multi-tab `storage` handling)
- Risk: UI regressions go unnoticed; only the rules and some CSS rules are covered
- Priority: Medium

## Fragile Areas
**Deploy file list:**
- Files: `.github/workflows/pages.yml:45`
- A new top-level file or folder the page needs is not published until added to the `cp -r` line.

**`settleUp` size:**
- Files: `js/trip.js:271`
- Cost grows as 3^n; it throws above 16 open people. Safe because trips cap at 8 people (`MAX_PEOPLE`); raising that cap needs a rethink.

## Security Considerations
- User text is rendered only as text nodes, so no HTML injection. Keep it so; `icon()` uses `innerHTML` only with the fixed `ICONS` table (`js/app.js:42`).

## Other
- `README.md:14` ends with a stray line "Changed on main by the live run to cause a conflict." that doesn't belong in the readme.
- Data lives only in one browser's storage: clearing site data or switching phone loses the trip. No export or sync.

---
*Concerns audit: 2026-12-08*
