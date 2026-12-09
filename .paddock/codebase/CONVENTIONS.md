# Coding Conventions

**Analysis Date:** 2026-12-09

## Style
- No linter or formatter configured: match the existing files
- 2 spaces, single quotes, semicolons (`server.mjs`)

## Code
- ES modules everywhere (`package.json:4`)
- Named exports, arrow functions for small helpers (`src/greeting.js:1`)
- `camelCase` for functions and variables
- Node built-ins imported with the `node:` prefix (`server.mjs:1`)
- Relative imports with the file extension, no path aliases (`src/main.js:1`)

## Keep
- Logic in its own module so it can be unit tested; `src/main.js` only touches the page
- No runtime dependencies so far

---

*Convention analysis: 2026-12-09*
