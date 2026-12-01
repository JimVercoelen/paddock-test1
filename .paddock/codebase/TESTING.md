# Testing Patterns

**Analysis Date:** 2026-12-01

## Unit tests

**Runner:** Node built-in test runner (`node:test`) with `node:assert/strict` (`test/rides.test.js:3`). No config file.

```bash
npm test        # node --test test/*.test.js
```

- Scope: `rides.js` only, loaded with `require('../rides.js')`
- Files: `test/<module>.test.js`
- Structure: `describe` per exported function, `it` per rule, plain-English names (`test/rides.test.js:182`)
- Fixtures: a `ride(over)` factory with defaults (`test/rides.test.js:23`) and a fixed `NOW` timestamp (`test/rides.test.js:21`)
- Mocking: no library; a `fakeStorage()` over a `Map` stands in for `localStorage` (`test/rides.test.js:31`); throwing stubs test blocked storage
- Guard tests: `rides.js` uses no DOM APIs, requires nothing, and `package.json` has no runtime dependencies (`test/rides.test.js:343`)

## Integration tests

- None as a separate layer; the e2e specs cover `app.js` + `rides.js` + `localStorage` together.

## End-to-end tests

**Runner:** Playwright `@playwright/test` ^1.65.1, Chromium only (`playwright.config.js`)

```bash
npm install
npx playwright install chromium
npm run test:e2e   # playwright test
```

- The page is opened from disk: `PAGE_URL` is a `file://` URL to `index.html` (`e2e/helpers.js:6`); no web server
- Fixed `en-GB` locale and `Europe/Amsterdam` time zone; `todayISO()` in `e2e/helpers.js:9` uses the same zone
- Files: `e2e/<area>.spec.js`; test names start with the ticket's acceptance-criterion number (`'1. opens from a file ...'`, `e2e/rides.spec.js:13`) and the file header names the ticket (`// RIDE-4: ...`)
- Shared helpers: `form(page)` locators by label and `addRide(page, {...})` (`e2e/helpers.js:14`)
- Locators: by role and label first (`getByRole`, `getByLabel`), ids or `data-testid="total"` for values
- Storage failure: `page.addInitScript` patches `Storage.prototype.setItem` to throw (`e2e/rides.spec.js:131`)
- Dialogs: answer `confirm()` with `page.once('dialog', ...)` (`e2e/delete.spec.js:12`)
- Two tabs: a second page from the same `context` (`e2e/delete.spec.js:120`)
- Layout: desktop and phone viewports in `e2e/layout.spec.js`
- Screenshots as evidence: `testInfo.attach` per step in `e2e/flow.spec.js:14`
- CI: retries 1, `forbidOnly`, HTML report; traces and screenshots kept on failure

## Coverage

**Requirements:** none enforced; no coverage tool configured.

## What CI runs

- `.github/workflows/ci.yml` on every pull request and push to `main`: job `unit` (`npm test`, Node 22) and job `e2e` (Playwright in Chromium, report uploaded on failure)

## What's missing

- No coverage reporting for either layer.
- No linter or formatter check in CI.
- E2E runs in Chromium only; no Firefox or WebKit project.

---

*Testing analysis: 2026-12-01*
