# Technology Stack

**Analysis Date:** 2026-12-18

## Languages

- JavaScript (ES modules, `"type": "module"` in `package.json:4`)
- HTML: one page, `index.html`

## Runtime

- Node.js for the local server and tools; no version pinned
- Browser: the page loads `src/main.js` as a module, unbundled (`index.html:7`)
- Package manager: npm. Lockfile: missing

## Frameworks

- App: none (plain JavaScript, Node `http` server in `server.mjs`)
- Unit tests: Vitest `^5.1.2` (`package.json:12`)
- Browser tests: Playwright `1.65.1` (`package.json:11`)

## Configuration

- `PORT`: optional, default 5173 (`server.mjs:7`)
- `vitest.config.js`, `playwright.config.js`
- No build step

## Run

```bash
npm install
npm start          # http://localhost:5173
```

## Deploy

- None set up
