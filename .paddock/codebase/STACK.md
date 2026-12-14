# Technology Stack

**Analysis Date:** 2026-12-14

## Languages
- JavaScript (ES modules, `package.json:4`) - the page, the server and the tests
- HTML - `index.html`

## Runtime
- Node.js runs the server and the tools; no version pinned
- Browser runs `src/main.js` as a module (`index.html:7`)
- Package manager: npm. Lockfile: missing

## Frameworks
- No app framework: plain DOM and `node:http` (`server.mjs:1`)
- Vitest `^5.1.2` - unit tests (`vitest.config.js`)
- Playwright `1.65.1` (`@playwright/test`) - browser tests (`playwright.config.js`)

## Key Dependencies
- Development only (`package.json:10`); the app has no runtime dependencies

## Run, build, deploy
- `npm install`, then `npm start`: http://localhost:5173 (`server.mjs`)
- Port: `PORT`, default 5173 (`server.mjs:7`)
- No build step: files are served as they are
- No deploy setup

---

*Stack analysis: 2026-12-14*
