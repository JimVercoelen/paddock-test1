# Coding Conventions

**Analysis Date:** 2026-12-17

- ES modules with named exports and explicit `.js` extensions in imports (`src/main.js:1`).
- Arrow-function exports, `const` (`src/greeting.js:1`). Single quotes, semicolons, 2-space indent.
- No linter or formatter configured: follow the existing style by hand.
- No logging, no error handling beyond the server's catch-all 404 (`server.mjs:16`).
- Tests: Vitest imports `expect, test` explicitly (`src/greeting.test.js:1`); Playwright uses `@playwright/test`.
- No path aliases, no barrel files.

---

*Convention analysis: 2026-12-17*
