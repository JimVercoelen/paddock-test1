# Technology Stack

**Analysis Date:** 2026-12-08

## Languages
- JavaScript (ES modules, no transpiling): all logic, `js/trip.js`, `js/app.js`
- CSS: `css/style.css`; HTML: `index.html`

## Runtime
- Browser: runs `js/app.js` as `<script type="module">` (`index.html:9`)
- Node 22: only for tests and CI (`.github/workflows/pages.yml:26`)
- No dependencies, no lockfile; `package.json` only sets `"type": "module"` and the `test` script

## Frameworks
- None. Screens are built with a small `h()` DOM helper (`js/app.js:23`)
- Tests: Node's built-in `node:test` and `node:assert/strict`
- No build step, no bundler

## How to run
- Serve the repo root over http (modules don't load from `file://`): `python3 -m http.server 8080 --bind 127.0.0.1` (`.paddock/RUNNING.md`)
- Test: `npm test` runs `node --test "test/*.test.js"` (`package.json:6`)
- Deploy: push to `main`; `.github/workflows/pages.yml` publishes `index.html`, `css/`, `js/` to GitHub Pages

## Configuration
- No env vars, no secrets
- `.paddock/run.json`, `.paddock/RUNNING.md`: how Paddock starts the page locally

---
*Stack analysis: 2026-12-08*
