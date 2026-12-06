# External Integrations

**Analysis Date:** 2026-12-06

## APIs and outside services

None. The page calls no outside service.

## Data storage, auth, monitoring

Browser `localStorage` only; no auth, no monitoring.

## CI/CD and hosting

- `.github/workflows/test.yml`: type check, tests and build on every pull request and branch push.
- `.github/workflows/publish.yml`: on every push to `main`, tests, builds and publishes to GitHub Pages (Pages source must be "GitHub Actions"; the repo is public).

## Environment configuration

No env vars and no `.env` files.

---

*Integration audit: 2026-12-06*
