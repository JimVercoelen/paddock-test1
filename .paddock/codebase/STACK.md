# Technology Stack

**Analysis Date:** 2026-12-01

## Languages

**Primary:**
- JavaScript (ES5-style, `'use strict'`, `var`, IIFEs): browser code in `rides.js` and `app.js`
- HTML and CSS: the single page `index.html` and `style.css`

**Secondary:**
- JavaScript (Node, CommonJS, ES2015+): tests in `test/rides.test.js`, `e2e/*.spec.js`, `playwright.config.js`

## Runtime

**Environment:**
- Any modern browser; the page runs straight from `file://` (no server), see `index.html:56`
- Node >= 20 for the tests only (`package.json:11`); CI uses Node 22 (`.github/workflows/ci.yml:19`)

**Package Manager:**
- npm
- Lockfile: present (`package-lock.json`)

## Frameworks

**Core:**
- None. Plain DOM APIs, no framework, no bundler, no runtime dependencies (`package.json` has only `devDependencies`)

**Testing:**
- Node built-in test runner (`node:test`, `node:assert/strict`): unit tests, `test/rides.test.js:3`
- Playwright `@playwright/test` ^1.65.1: end-to-end tests in Chromium, `playwright.config.js`

**Build/Dev:**
- No build step. Files are served as they are.

## Key Dependencies

**Critical:**
- None at runtime. Keep it that way: `test/rides.test.js:365` fails if `package.json` gains `dependencies`.

**Infrastructure:**
- `@playwright/test` (dev only) - e2e runner and browser driver

## Configuration

**Environment:**
- No env vars for the app. Playwright reads `CI` to switch retries, `forbidOnly` and the HTML reporter (`playwright.config.js:8`)

**Build:**
- `playwright.config.js`: Desktop Chrome, locale `en-GB`, time zone `Europe/Amsterdam`, traces and screenshots on failure

## How to run

- Open the page: double-click `index.html` or serve the folder from any static host
- Unit tests: `npm test` (`node --test test/*.test.js`)
- E2E tests: `npm install`, `npx playwright install chromium`, `npm run test:e2e`

## Platform Requirements

**Development:**
- Node 20+ and a Chromium install for Playwright

**Production:**
- Any static host (README suggests GitHub Pages) or a local file. No deploy is configured in the repo.

---

*Stack analysis: 2026-12-01*
