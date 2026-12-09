# Technology Stack

**Analysis Date:** 2026-12-09

## Languages
- JavaScript, ES modules (`package.json:4`): browser code, server and tests
- HTML: the one page (`index.html`)

## Runtime
- Node.js, no version pinned
- npm; no lockfile committed

## Frameworks
- None: plain browser JavaScript and Node's own `http` module (`server.mjs:1`)
- Vitest `^5.1.2`: unit tests (`package.json:12`)
- Playwright `1.65.1`: browser tests (`package.json:11`)

## Dependencies
- No runtime dependencies, only the two test tools above

## Run
- `npm install`, then `npm start`: http://localhost:5173 (`package.json:6`)
- `PORT` changes the port (`server.mjs:7`)

## Build and deploy
- No build step: files are served as they are
- No deploy setup in the repo

---

*Stack analysis: 2026-12-09*
