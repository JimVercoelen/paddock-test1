# Testing Patterns

**Analysis Date:** 2026-12-01

## Test Types

| Layer | Tool | Tests | Command |
|-------|------|-------|---------|
| Unit | None | None | None |
| Integration | None | None | None |
| Checks through the screens | None | None | None |

## CI

No CI (no `.github/workflows/`).

## What's missing

- Unit tests: no test tool and no tests. Add the stack's usual runner with the first code.
- Integration tests: no tool and no tests.
- Checks through the screens: no tool and no tests (once there is a UI, add Playwright).
- CI: nothing runs on pull requests. Add a workflow that runs the tests.

---

*Testing analysis: 2026-12-01*
