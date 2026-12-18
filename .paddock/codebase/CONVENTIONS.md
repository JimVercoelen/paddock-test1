# Coding Conventions

**Analysis Date:** 2026-12-18

- ES modules with named exports and explicit `.js` extensions in imports (`src/main.js:1`)
- Arrow functions, `const`, single quotes, semicolons, 2-space indent (`src/greeting.js`)
- Node built-ins imported with the `node:` prefix (`server.mjs:1`)
- No linter or formatter configured
- Tests: `import { expect, test } from 'vitest'`, one `test()` per behaviour (`src/greeting.test.js`)
- Errors: caught and answered with an HTTP status, no logging framework (`console.log` only at server start)
- Comments: none; keep code self-explanatory

---

*Convention analysis: 2026-12-18*
