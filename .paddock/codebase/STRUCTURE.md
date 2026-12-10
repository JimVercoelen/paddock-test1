# Codebase Structure

**Analysis Date:** 2026-12-10

## Layout

```
paddock-test1/
├── index.html            # the page
├── server.mjs            # local web server
├── src/                  # browser code, unit tests next to it
├── tests/e2e/            # browser tests
├── playwright.config.js
├── vitest.config.js
└── package.json          # commands and dev dependencies
```

## Where to Add New Code

- Page logic: a module in `src/`, imported from `src/main.js`
- Markup: inside `<main id="app">` in `index.html:10`, or rendered into it from `src/`
- Unit test: `src/<name>.test.js`
- Browser test: `tests/e2e/<name>.spec.js`

## Generated (ignored by git, `.gitignore:1`)

- `node_modules/`, `test-results/`, `playwright-report/`

---

*Structure analysis: 2026-12-10*
