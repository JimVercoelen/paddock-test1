# Testing Patterns

**Analysis Date:** 2026-12-06

## Test layers

| Layer | Framework | Command | Files |
|-------|-----------|---------|-------|
| Unit | None | None | None |
| Integration | None | None | None |
| Screen checks | None | None | None |

## CI

No CI: there is no `.github/workflows/` folder, so nothing runs before a merge.

## Screen checks

No screens.

## What's missing

- Every layer: no test tool and no tests. Pick a test runner that fits the stack when the first code lands (e.g. Vitest for TypeScript, pytest for Python).
- CI: no pipeline. Add one that runs the tests on every pull request.

---

*Testing analysis: 2026-12-06*
