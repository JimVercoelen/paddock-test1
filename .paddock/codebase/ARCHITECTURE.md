<!-- refreshed: 2026-12-18 -->
# Architecture

**Analysis Date:** 2026-12-18

## Overview
A static page with no framework. A small Node server serves the files; the browser loads `index.html`, which loads one module.

```text
browser -> server.mjs (static files) -> index.html -> src/main.js -> src/greeting.js
```

## Components
| Component | Responsibility | File |
|-----------|----------------|------|
| Static server | Serves files from the repo root, 404 otherwise | `server.mjs:9` |
| Page | One empty `<main id="app">`, loads the module | `index.html` |
| Entry | Sets the page title from `greeting` | `src/main.js:3` |
| Logic | `greeting(name)` returns the name | `src/greeting.js:1` |

## Data Flow
1. Browser requests `/` (`server.mjs:10`), server returns `index.html`
2. Page loads `./src/main.js` (`index.html:7`)
3. `main.js` sets `document.title` (`src/main.js:3`)

## Constraints
- No global state, no state management, no routing
- Server resolves paths inside the repo root and strips leading `..` (`server.mjs:10`)

## Error Handling
- Any file read error returns 404 "Not found" (`server.mjs:16`)

---

*Architecture analysis: 2026-12-18*
