# Testing Patterns

**Analysis Date:** 2026-12-02

## Test Framework

None. No test config, no test files.

## Test Types

| Layer | Framework | Command | Tests |
|-------|-----------|---------|-------|
| Unit | None | None | None |
| Integration | None | None | None |
| Checks through the screens | None | None | None |

## CI

No CI: no `.github/workflows/` folder, so nothing runs on pull requests.

## What's missing

- **Unit tests:** no tool and no tests. Add one with the first code (e.g. Vitest for TypeScript, pytest for Python).
- **Integration tests:** none.
- **Checks through the screens:** none. Add Playwright once there is a UI.
- **CI:** none. Add a workflow that runs the tests on every pull request.

---

*Testing analysis: 2026-12-02*
