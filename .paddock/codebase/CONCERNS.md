# Codebase Concerns

**Analysis Date:** 2026-12-17

**No lockfile:**
- Issue: `package-lock.json` is missing, so dependency versions float (`vitest` is `^5.1.2`).
- Files: `package.json`
- Fix approach: commit the lockfile.

**Server exposes the whole repo root:**
- Issue: any file in the repo (e.g. `package.json`, `server.mjs`) is served, not just a public folder.
- Files: `server.mjs:5`, `server.mjs:11`
- Impact: fine for a local dev server, unsafe if ever deployed.
- Fix approach: serve from a `public/` folder if it is ever deployed.

**No CI:**
- Tests only run by hand. Priority: Low for a starter.

---

*Concerns audit: 2026-12-17*
