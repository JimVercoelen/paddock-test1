# Codebase Structure

**Analysis Date:** 2026-12-18

```
./
├── index.html            # the page
├── server.mjs            # local file server
├── src/                  # browser code and unit tests
├── tests/e2e/            # browser tests
├── vitest.config.js
├── playwright.config.js
└── package.json
```

## Entry points

- `server.mjs`: `npm start`
- `src/main.js`: loaded by `index.html`

## Naming

- Lowercase file names: `src/greeting.js`
- Unit test beside its file: `src/greeting.test.js`
- Browser test: `tests/e2e/<name>.spec.js`

## Where to add new code

- Browser logic: `src/<name>.js`, imported from `src/main.js`
- Unit tests: `src/<name>.test.js` (only `src/` is picked up, `vitest.config.js:3`)
- Browser tests: `tests/e2e/`
- Markup: `index.html`, inside `<main id="app">`

## Generated, not committed

- `node_modules/`, `test-results/`, `playwright-report/` (`.gitignore`)
