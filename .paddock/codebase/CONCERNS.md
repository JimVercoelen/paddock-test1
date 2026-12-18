# Codebase Concerns

**Analysis Date:** 2026-12-19

## Security Considerations

**Server exposes the whole repo:**
- Risk: any file under the root is served, including `.git/` and local env files (`server.mjs:11-13`); `listen` names no host, so others on the network can reach it (`server.mjs:20`)
- Recommendations: serve only `index.html` and `src/`, listen on `127.0.0.1`

## Known Bugs

**A malformed URL can stop the server:**
- Trigger: a path such as `/%` makes `decodeURIComponent` throw outside the `try` (`server.mjs:10`)
- Fix approach: move the path handling into the `try`

## Dependencies at Risk

**No lockfile:**
- Risk: installs can resolve different versions (`package.json:12` uses a range)

---

*Concerns audit: 2026-12-19*
