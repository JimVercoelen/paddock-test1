# Technology Stack

**Analysis Date:** 2026-12-18

## Languages
- JavaScript (ES modules) - all code (`package.json:3` sets `"type": "module"`)
- HTML - the single page `index.html`

## Runtime
- Node.js (no version pinned; no `.nvmrc`), npm, lockfile missing

## Frameworks
- None: plain browser JS, no bundler
- Testing: Vitest `^5.1.2` (unit), Playwright `@playwright/test 1.65.1` (browser)
- Dev server: hand-written `server.mjs` (static files over `node:http`)

## Key Dependencies
- Only devDependencies, both for tests (`package.json:9-12`)

## Configuration
- `PORT` env var for the dev server, default 5173 (`server.mjs:7`)
- `vitest.config.js`, `playwright.config.js`

## Platform Requirements
- Development: Node and npm; `npx playwright install chromium` once
- Production: not defined (no build, no deploy config)

## Commands
- `npm start` serves the page on http://localhost:5173
- `npm test` runs Vitest; `npm run test:e2e` runs Playwright

---

*Stack analysis: 2026-12-18*
