# Coding Conventions

**Analysis Date:** 2026-12-09

## Style
No formatter or linter. Match the existing code:
- 2 spaces, single quotes, semicolons (`server.mjs`)
- Arrow functions for small helpers (`src/greeting.js:1`)
- camelCase names

## Modules
- ES modules with named exports (`src/greeting.js:1`)
- Relative imports include the `.js` extension: the browser needs it (`src/main.js:1`)
- Node built-ins are imported with the `node:` prefix (`server.mjs:1`)
- No path aliases, no barrel files

## Do not
- Import npm packages in page code: there is no bundler to resolve them.

## Errors and logging
- `try`/`catch` around file reads (`server.mjs:12`); `console.log` only
