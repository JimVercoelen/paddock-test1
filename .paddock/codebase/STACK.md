# Technology Stack

**Analysis Date:** 2026-12-17

## Languages
- JavaScript (ES modules, `"type": "module"` in `package.json:4`): all code. No TypeScript.
- HTML: one page, `index.html`.

## Runtime
- Node.js (no version pinned: no `.nvmrc`, no `engines`). Uses `node:http`, `node:fs/promises`.
- Package manager: npm. Lockfile: missing.

## Frameworks and tools
- No app framework: plain browser ES module `src/main.js`.
- Vitest `^5.1.2`: unit tests (`vitest.config.js`).
- Playwright `@playwright/test` `1.65.1`: browser tests (`playwright.config.js`).
- No build step, no bundler.

## Run
- `npm install`, then `npm start` (`node server.mjs`): static server on `http://localhost:5173` (`server.mjs:7`, `PORT` env overrides).
- `npm test`: `vitest run`. `npm run test:e2e`: `playwright test` (`npx playwright install chromium` once).

## Configuration
- Only env var: `PORT` (`server.mjs:7`).

## Production
- Not detected: no deploy config.

---

*Stack analysis: 2026-12-17*
