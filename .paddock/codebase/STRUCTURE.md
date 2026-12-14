# Codebase Structure

**Analysis Date:** 2026-12-14

## Directory Layout

```
.
├── index.html            # The page
├── server.mjs            # Local static server
├── src/                  # Page code and its unit tests
├── tests/e2e/            # Browser tests
├── playwright.config.js  # Browser test setup
└── vitest.config.js      # Unit test setup
```

## Where to Add New Code
- **Page logic:** a module in `src/`, imported from `src/main.js`
- **Markup:** `index.html`, inside `<main id="app">`
- **Unit test:** `src/<name>.test.js`, next to the module
- **Browser test:** `tests/e2e/<name>.spec.js`

## Naming
- Lowercase file names: `src/greeting.js`, `src/greeting.test.js`, `tests/e2e/page.spec.js`

## Special Directories
- `test-results/`, `playwright-report/`, `node_modules/`: generated, ignored (`.gitignore`)

---

*Structure analysis: 2026-12-14*
