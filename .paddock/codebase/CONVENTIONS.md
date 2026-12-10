# Coding Conventions

**Analysis Date:** 2026-12-10

## Naming

- Files lowercase: `greeting.js`; tests `*.test.js` (unit), `*.spec.js` (browser)
- Functions and variables camelCase

## Style (no linter or formatter set up)

- 2-space indent, single quotes, semicolons
- `const` and arrow functions (`src/greeting.js:1`)

## Modules

- ES modules with named exports (`src/greeting.js:1`)
- Relative imports include `.js` (`src/main.js:1`)
- Node built-ins use the `node:` prefix (`server.mjs:1`)

## Patterns

- Keep logic in pure functions in `src/` so it can be unit tested; `src/main.js` only connects it to the page
- No runtime dependencies (`package.json:10`)

---

*Convention analysis: 2026-12-10*
