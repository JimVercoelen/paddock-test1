# Codebase Concerns

**Analysis Date:** 2026-12-10

Fine for local use. Fix the first two before putting `server.mjs` online.

## Security

**Every file is served:**
- Risk: anything under the repo root can be downloaded, including `.git/` and a `.env` if one is added
- Files: `server.mjs:11`
- Fix: serve only `index.html` and `src/`

**Open to the local network:**
- Risk: `listen` has no host, so other machines on the network can reach it (`server.mjs:20`)
- Fix: listen on `127.0.0.1`

## Bugs

**A malformed address can stop the server:**
- Trigger: request `/%`; `decodeURIComponent` throws outside the `try` (`server.mjs:10`)
- Fix: move that line inside the `try`

**Folder names with spaces:**
- Symptom: every page is "Not found", because `root` stays URL-encoded (`server.mjs:5`)
- Fix: use `fileURLToPath`

## Reproducibility

- No lockfile, so installs can differ (`package.json:10`)
- No Node version pinned

---

*Concerns audit: 2026-12-10*
