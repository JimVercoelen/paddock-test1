# Codebase Structure

**Analysis Date:** 2026-12-17

## Layout
```
./
├── index.html            # the page
├── server.mjs            # static file server
├── src/                  # browser code and its unit tests
├── tests/e2e/            # Playwright browser tests
├── vitest.config.js      # unit test config
├── playwright.config.js  # browser test config
└── package.json
```

## Key files
- Entry: `index.html`, `src/main.js`, `server.mjs`.
- Logic: `src/greeting.js`.
- Tests: `src/greeting.test.js` (unit), `tests/e2e/page.spec.js` (browser).

## Naming
- Source files: lowercase, e.g. `greeting.js`. Unit tests beside the code: `<name>.test.js`. Browser tests: `<name>.spec.js` in `tests/e2e/`.

## Where to add code
- New logic: `src/<name>.js` with `src/<name>.test.js` beside it (Vitest only picks up `src/**/*.test.js`).
- New page behaviour: import it from `src/main.js`.
- New browser test: `tests/e2e/<name>.spec.js`.

## Special directories
- `node_modules`, `test-results`, `playwright-report`: generated, git-ignored (`.gitignore`).

---

*Structure analysis: 2026-12-17*
