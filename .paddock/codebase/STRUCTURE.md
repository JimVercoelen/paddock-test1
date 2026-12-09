# Codebase Structure

**Analysis Date:** 2026-12-09

## Layout
```
index.html            the page
server.mjs            the local web server
src/                  page code, unit tests next to it
tests/e2e/            browser tests
package.json          scripts and dev tools
vitest.config.js      unit test setup
playwright.config.js  browser test setup
README.md             how to run it
```

## Where to add new code
- Page logic: `src/<name>.js`, imported from `src/main.js`
- Unit test: `src/<name>.test.js`
- Browser test: `tests/e2e/<name>.spec.js`
- Markup: inside `<main id="app">` (`index.html:10`)

## Naming
- Lowercase file names; `.test.js` for unit tests, `.spec.js` for browser tests

## Not committed
- `node_modules`, `test-results`, `playwright-report` (`.gitignore`)
