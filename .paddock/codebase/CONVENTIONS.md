# Coding Conventions

**Analysis Date:** 2026-12-01

## Code Style

**Formatting:**
- No formatter config. Two-space indent, single quotes, semicolons (as in `rides.js`).
- Browser scripts use `var` and function expressions so they run as classic scripts without a build step.

**Linting:**
- None set (no linter config).

## Patterns

- Logic stays out of the DOM (`rides.js`); page code goes in its own script.
- Pure functions returning new arrays; storage is passed in, never read from a global.
- User-facing messages live in `RideLog.MESSAGES`.

## Agent instructions

- No `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md` or PR template.

---

*Convention analysis: 2026-12-01 (updated by RIDE-2)*
