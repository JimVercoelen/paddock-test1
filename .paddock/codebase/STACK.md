# Technology Stack

**Analysis Date:** 2026-12-10

## Languages

- JavaScript (ES modules, `package.json:4`): page, server and tests
- HTML: the one page, `index.html`

## Runtime

- Node.js for the server and tests; no version pinned
- Browser for the page; `src/` is loaded as is (`index.html:7`)
- npm; no lockfile committed

## Frameworks

- No app framework. The server uses only Node's built-ins (`server.mjs:1`)
- Vitest `^5.1.2`: unit tests (`vitest.config.js:3`)
- Playwright `1.65.1`: browser tests (`playwright.config.js:3`)
- No build step, bundler or runtime dependencies (`package.json:10`)

## Commands (`package.json:5`, `README.md:5`)

```bash
npm install
npm start                          # http://localhost:5173
npm test                           # unit tests
npx playwright install chromium    # once
npm run test:e2e                   # browser tests
```

## Configuration

- `PORT`: the server's port, default 5173 (`server.mjs:7`)

## Deployment

- None set up

---

*Stack analysis: 2026-12-10*
