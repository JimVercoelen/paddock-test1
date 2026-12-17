<!-- refreshed: 2026-12-17 -->
# Architecture

**Analysis Date:** 2026-12-17

## Overview
A static one-page site with a tiny Node file server.

```text
Browser ──GET /──▶ server.mjs ──▶ index.html ──▶ src/main.js ──▶ src/greeting.js
```

## Components
| Component | Responsibility | File |
|-----------|----------------|------|
| Static server | Serves files from the repo root, 404 otherwise | `server.mjs:9` |
| Page | Empty `<main id="app">`, loads the script | `index.html:7` |
| Entry script | Sets `document.title` from `greeting` | `src/main.js:3` |
| Greeting | Returns the name it is given | `src/greeting.js:1` |

## Pattern
- No framework, no layers: ES modules imported by relative path.
- Data flow: browser requests a path, server maps it to a file under the root and returns it with a content type from a small table (`server.mjs:6`).
- State: none.

## Entry points
- `server.mjs`: started by `npm start` and by Playwright's `webServer`.
- `index.html` → `src/main.js`: the browser entry.

## Constraints
- Server serves the whole repo root (including `package.json`, `src/`), not a `public/` folder.
- Error handling: any read failure returns 404 (`server.mjs:16`).

---

*Architecture analysis: 2026-12-17*
