# External Integrations

**Analysis Date:** 2026-12-08

## APIs & External Services
None. The page makes no network calls and has no backend.

## Data Storage
- Browser `localStorage`, key `trips.trip` (`js/trip.js:3`), read and written only through `loadTrip`, `saveTrip`, `clearTrip` (`js/trip.js:102-134`)
- No database, no file storage, no cache

## Authentication & Identity
None. One trip per browser, no accounts.

## Monitoring & Observability
None. No error tracking or logging.

## CI/CD & Deployment
- GitHub Actions `Test and publish` (`.github/workflows/pages.yml`): job `test` runs `npm test` on every pull request and push to `main`
- Job `publish` (main only, after `test`): copies `index.html`, `css`, `js` into `_site` and deploys with `actions/deploy-pages@v4`
- Hosting: GitHub Pages, https://jimvercoelen.github.io/paddock-test1/

## Environment Configuration
- None required; no `.env` files

## Webhooks & Callbacks
- Incoming: none
- Outgoing: none

---
*Integration audit: 2026-12-08*
