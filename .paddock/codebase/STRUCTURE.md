# Codebase Structure

**Analysis Date:** 2026-12-18

## Layout
```
./
├── index.html          # the page
├── server.mjs          # static dev server
├── src/                # browser code and its unit tests
├── tests/e2e/          # Playwright browser tests
├── vitest.config.js    # unit test config
├── playwright.config.js# browser test config
└── package.json
```

## Key Files
- Entry: `index.html`, `src/main.js`
- Logic: `src/greeting.js`
- Config: `package.json`, `vitest.config.js`, `playwright.config.js`
- Tests: `src/greeting.test.js`, `tests/e2e/page.spec.js`

## Naming
- Source `kebab/lowercase.js`; unit tests beside the source as `*.test.js`; browser tests `*.spec.js` in `tests/e2e/`

## Where to Add New Code
- Browser code and helpers: `src/`, imported from `src/main.js`
- Unit tests: next to the file, `src/<name>.test.js`
- Browser tests: `tests/e2e/<name>.spec.js`

## Special Directories
- `node_modules`, `test-results`, `playwright-report`: generated, git-ignored (`.gitignore`)

---

*Structure analysis: 2026-12-18*
