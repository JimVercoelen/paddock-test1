# Technology Stack

**Analysis Date:** 2026-12-19

## Languages

- JavaScript (ES modules, `"type": "module"` in `package.json:4`): the page and the server
- HTML: `index.html`

## Runtime

- Browser for the page, Node.js for the server and tests (no version pinned)
- npm; no lockfile committed

## Frameworks

- No app framework, no build step: the browser loads `src/` files as they are (`index.html:7`)
- Vitest `^5.1.2`: unit tests (`package.json:12`)
- Playwright `1.65.1`: browser tests (`package.json:11`)

## Key Dependencies

- No runtime dependencies; the server uses only `node:` modules (`server.mjs:1-3`)

## Configuration

- `PORT` (optional, default 5173): `server.mjs:7`
- `vitest.config.js`, `playwright.config.js` (both expect port 5173 for browser tests)

## Run

```bash
npm install
npm start    # http://localhost:5173
```

## Platform Requirements

- Production: no deploy target or build config in the repo

---

*Stack analysis: 2026-12-19*
