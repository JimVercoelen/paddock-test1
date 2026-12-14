# Coding Conventions

**Analysis Date:** 2026-12-14

## Code Style
- No formatter or linter configured
- 2 spaces, single quotes, semicolons (`server.mjs`)
- ES modules only (`package.json:4`)

## Patterns
- Named exports, small arrow functions: `export const greeting = (name) => ...` (`src/greeting.js:1`)
- `camelCase` names
- Relative imports with the `.js` extension (`src/main.js:1`)
- Node built-ins with the `node:` prefix (`server.mjs:1`)

## Error Handling
- `try`/`catch` around file reads, answering 404 (`server.mjs:12`)

## Don't
- Don't add a build step or a runtime dependency without a ticket asking for it: the app has neither

---

*Convention analysis: 2026-12-14*
