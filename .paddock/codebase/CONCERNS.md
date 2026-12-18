# Codebase Concerns

**Analysis Date:** 2026-12-18

## Tech Debt
- No lockfile: installs can drift (`package.json`)
- `greeting` is a placeholder that returns its input (`src/greeting.js:1`)

## Security
- `server.mjs` is a dev server only; not hardened for production use

## Test Coverage Gaps
- `server.mjs` has no tests (Low)
- No CI (Medium)

---

*Concerns audit: 2026-12-18*
