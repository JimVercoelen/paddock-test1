# Coding Conventions

**Analysis Date:** 2026-12-19

## Code Style

- No formatter or linter configured: match the existing files
- 2 spaces, single quotes, semicolons (`server.mjs`)

## Patterns

- ES modules with named exports and arrow functions (`src/greeting.js:1`)
- Relative imports with the `.js` extension (`src/main.js:1`); no path aliases
- Keep logic in pure functions in their own module so Vitest can test them; `src/main.js` only touches the page
- Node built-ins with the `node:` prefix (`server.mjs:1-3`)
- No runtime dependencies (`package.json`)

---

*Convention analysis: 2026-12-19*
