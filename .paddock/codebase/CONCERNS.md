# Codebase Concerns

**Analysis Date:** 2026-12-09

## Bugs
- **A malformed address can stop the server.**
  `decodeURIComponent` runs outside the `try` (`server.mjs:10`), so a request like `/%` throws unhandled.
- **A folder path with spaces breaks the server.**
  `root` is a URL pathname, still percent-encoded (`server.mjs:5`); use `fileURLToPath`.

## Security
- **Every file in the folder is served**, including `.git` and any `.env` (`server.mjs:11`).
- **The server is reachable from the local network:** `listen` gets no host (`server.mjs:20`).
- Fine for local work only. Before hosting it: serve one public folder.

## Dependencies
- No lockfile, so installs can differ between machines (`package.json`).

## Test gaps
- The server has no tests (`server.mjs`).
