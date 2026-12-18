# Codebase Structure

**Analysis Date:** 2026-12-19

## Directory Layout

```
./
├── index.html            # the only page
├── server.mjs            # static file server
├── src/                  # page code and its unit tests
├── tests/e2e/            # browser tests
├── vitest.config.js      # unit tests: src/**/*.test.js
└── playwright.config.js  # browser tests
```

## Where to Add New Code

- Page logic: `src/<name>.js`, wired from `src/main.js`
- Unit test: `src/<name>.test.js`, beside the code
- Browser test: `tests/e2e/<name>.spec.js`
- Markup: inside `<main id="app">` in `index.html:10`, or rendered into it from `src/main.js`

## Naming Conventions

- Lowercase file names: `greeting.js`, `greeting.test.js`, `page.spec.js`

---

*Structure analysis: 2026-12-19*
