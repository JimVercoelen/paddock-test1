# Codebase Concerns

**Analysis Date:** 2026-12-09

## Known bugs
**A badly encoded address stops the server:**
- `decodeURIComponent` runs outside the `try` (`server.mjs:10`), so a request like `/%` throws and Node exits
- Fix: move it inside the `try` and answer 400

**A folder path with spaces gives 404 for everything:**
- The root is taken from a URL path, which stays percent-encoded (`server.mjs:5`)
- Fix: use `fileURLToPath`

## Security
**The server hands out every file in the folder:**
- Includes `.git/` and any `.env` added later (`server.mjs:11`)
- It listens on all network interfaces, so others on the same network can reach it (`server.mjs:20`)
- Fix before any real use: serve only the page's files and listen on `localhost`

## Tech debt
- No lockfile: installs can differ between machines (`package.json:10`)

## Test coverage gaps
- The server has no tests (`server.mjs`)

---

*Concerns audit: 2026-12-09*
