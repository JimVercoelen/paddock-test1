# Codebase Structure

**Analysis Date:** 2026-12-09

## Layout

```
index.html            # the one page
server.mjs            # local file server
src/                  # browser code, unit tests next to it
tests/e2e/            # browser tests
package.json          # scripts and test tools
vitest.config.js      # unit test settings
playwright.config.js  # browser test settings
```

## Naming
- Source files: lowercase `.js` (`src/greeting.js`)
- Unit tests: `<name>.test.js` next to the file (`src/greeting.test.js`)
- Browser tests: `<name>.spec.js` in `tests/e2e/` (`tests/e2e/page.spec.js`)

## Where to add new code
- Logic: a module in `src/`, with its test beside it
- Screen content: render into `#app` (`index.html:10`) from `src/main.js`
- A browser test: `tests/e2e/`

---

*Structure analysis: 2026-12-09*
