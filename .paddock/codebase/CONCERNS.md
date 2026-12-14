# Codebase Concerns

**Analysis Date:** 2026-12-14

Found by reading the code, not by running it.

## Security
**The server shares the whole repo folder:**
- Risk: any file in it can be read, including `.git/` or a local `.env`
- Files: `server.mjs:11`, and `server.mjs:20` sets no host, so other devices on the network can reach it
- Fix: serve only `index.html` and `src/`, and listen on `127.0.0.1`

## Known Bugs
**A badly encoded address can stop the server:**
- Trigger: a request such as `/%`
- Files: `server.mjs:10` (`decodeURIComponent` is outside the `try`)

**A folder path with spaces or special characters gives 404 for every file:**
- Files: `server.mjs:5` (`URL.pathname` stays percent-encoded; use `fileURLToPath`)

## Fragile Areas
**Port:**
- `PORT` changes the server (`server.mjs:7`) but the browser tests stay on 5173 (`playwright.config.js:5`)

## Tech Debt
**No lockfile:**
- Installs can get different versions (`package.json:10`)

## Test Coverage Gaps
- See `TESTING.md`, "What's missing"

---

*Concerns audit: 2026-12-14*
