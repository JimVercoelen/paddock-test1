# Codebase Concerns

**Analysis Date:** 2026-12-18

## Security

**The server serves every file in the repo:**
- Risk: `.git/`, a `.env` or any other local file in the root can be fetched, and `listen` has no host, so others on the same network can reach it
- Files: `server.mjs:9-20`
- Fix: serve a public folder or an allow list, and listen on `127.0.0.1`

## Known bugs

**A badly encoded address can stop the server:**
- Trigger: request `/%E0%A4%A`; `decodeURIComponent` throws outside the `try`
- Files: `server.mjs:10`
- Fix: move it inside the `try`, answer 400

**Folder paths with spaces give 404 on everything:**
- Cause: `URL.pathname` stays percent-encoded
- Files: `server.mjs:5`
- Fix: use `fileURLToPath`

## Dependencies

**No lockfile:**
- Risk: installs can resolve different versions
- Files: `package.json`

## Test coverage gaps

- `server.mjs`: only reached through one browser test
