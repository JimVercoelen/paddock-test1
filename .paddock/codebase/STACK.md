# Technology Stack

**Analysis Date:** 2026-12-09

## Languages
- JavaScript, ES modules (`package.json:4`)
- HTML (`index.html`)

## Runtime
- Node.js for the server and tests; no version pinned
- Browser for the page, no bundler
- npm; no lockfile committed

## Frameworks
- None: the server uses `node:http` (`server.mjs:1`), the page is plain DOM code (`src/main.js`)
- Vitest `^5.1.2`: unit tests (`package.json:12`)
- Playwright `1.65.1`: browser tests (`package.json:11`)

## Dependencies
- Development only. Nothing is needed at runtime.

## Run and build
- `npm install`, then `npm start` (`package.json:6`): http://localhost:5173
- `PORT` changes the port (`server.mjs:7`)
- No build step: files are served as they are

## Production
- No deploy setup
