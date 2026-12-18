# Coding Conventions

**Analysis Date:** 2026-12-18

## Style

- No formatter or linter configured: match the existing files
- 2 spaces, single quotes, semicolons (`src/main.js`)

## Modules

- ES modules only, named exports (`src/greeting.js:1`)
- Relative imports with the `.js` extension (`src/main.js:1`)
- Node built-ins with the `node:` prefix (`server.mjs:1-3`)
- External packages before local files (`src/greeting.test.js:1-2`)

## Functions and naming

- camelCase; small arrow functions for pure logic (`src/greeting.js:1`)
- Keep logic in pure modules and DOM writes in `src/main.js`, so it can be unit tested

## Errors and logging

- `try`/`catch` around file reads, answer 404 (`server.mjs:12-19`)
- `console.log` only for the server address (`server.mjs:20`)

## Comments

- None in the code
