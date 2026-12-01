# Codebase Structure

**Analysis Date:** 2026-12-01

## Directory Layout

```
paddock-test1/
├── .github/workflows/ci.yml   # CI: unit + e2e on PRs and main
├── index.html                 # The page (markup, ids the scripts and tests use)
├── style.css                  # Design system and layout
├── rides.js                   # Logic: validate, sort, total, format, load/save
├── app.js                     # UI: DOM, copy, render, events
├── test/rides.test.js         # Unit tests for rides.js (node:test)
├── e2e/                       # Playwright specs + helpers
├── playwright.config.js       # E2E config (file://, Chromium)
├── package.json               # Scripts and the one dev dependency
└── README.md                  # What it is, storage notes, how to test
```

## Directory Purposes

**Root:**
- Purpose: the app itself; every runtime file sits at the top level and is referenced relatively from `index.html`
- Key files: `index.html`, `rides.js`, `app.js`, `style.css`

**`test/`:**
- Purpose: Node unit tests for `rides.js`
- Key files: `test/rides.test.js`

**`e2e/`:**
- Purpose: Playwright browser tests against `index.html` from disk
- Key files: `e2e/helpers.js` (page URL, `form()`, `addRide()`), `e2e/rides.spec.js` (add/list/total), `e2e/delete.spec.js` (delete), `e2e/layout.spec.js` (desktop/phone layout), `e2e/flow.spec.js` (full flow with screenshots)

## Key File Locations

**Entry Points:**
- `index.html`: loads `style.css`, `rides.js`, `app.js`

**Configuration:**
- `package.json`: `test` and `test:e2e` scripts, Node >= 20
- `playwright.config.js`: browser, locale, time zone, reporters

**Core Logic:**
- `rides.js`: everything that can be tested without a browser

## Naming Conventions

**Files:**
- Lowercase single words: `rides.js`, `app.js`
- Unit tests: `<module>.test.js` in `test/`; e2e: `<area>.spec.js` in `e2e/`

**DOM ids:**
- Kebab case with a `ride-` prefix for form parts: `ride-date`, `ride-km-err`, `ride-note-count` (`index.html:27`)

## Where to Add New Code

**New feature:**
- Logic: a new function in `rides.js`, exported on `RideLog`; tests in `test/rides.test.js`
- UI: markup in `index.html`, wiring and copy in `app.js`, styles in `style.css`
- E2E: a new `e2e/<feature>.spec.js` using `e2e/helpers.js`

**Utilities:**
- Pure helpers: inside `rides.js`. DOM helpers: inside the `app.js` IIFE. E2E helpers: `e2e/helpers.js`.

## Special Directories

**`node_modules/`, `test-results/`, `playwright-report/`:**
- Purpose: installs and Playwright output
- Generated: Yes
- Committed: No (`.gitignore`)

---

*Structure analysis: 2026-12-01*
