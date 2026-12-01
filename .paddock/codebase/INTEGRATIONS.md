# External Integrations

**Analysis Date:** 2026-12-01

## APIs & External Services

- None. The page makes no network calls and loads no third-party scripts or fonts (`index.html`, system font stack in `style.css:21`).

## Data Storage

**Databases:**
- None. Rides live in the browser's `localStorage` under the key `rideLog.rides.v1` (`rides.js:11`). See `DATA.md`.

**File Storage:**
- None

**Caching:**
- None

## Authentication & Identity

**Auth Provider:**
- None. Single-user, single-device page.

## Browser APIs used

- `window.localStorage` via `getStorage()` with a fallback when access throws (`app.js:43`)
- `storage` event to follow changes made in another tab (`app.js:275`)
- `window.confirm()` before a delete (`app.js:256`)

## Monitoring & Observability

**Error Tracking:**
- None

**Logs:**
- None. Errors are shown to the person (field errors, save-failed banner), never logged.

## CI/CD & Deployment

**Hosting:**
- Not configured. Any static host or a local file works.

**CI Pipeline:**
- GitHub Actions, `.github/workflows/ci.yml`: on every pull request and on push to `main`
  - job `unit`: `npm test` on Node 22
  - job `e2e`: `npm ci`, `npx playwright install --with-deps chromium`, `npm run test:e2e`; uploads `playwright-report/` on failure (7 days)

## Environment Configuration

**Required env vars:**
- None. `CI` is read by `playwright.config.js` only.

**Secrets location:**
- None used.

## Webhooks & Callbacks

**Incoming:**
- None

**Outgoing:**
- None

---

*Integration audit: 2026-12-01*
