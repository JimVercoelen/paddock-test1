<!-- refreshed: 2026-12-09 -->
# Architecture

**Analysis Date:** 2026-12-09

## System Overview

```text
Browser: index.html -> src/main.js -> src/greeting.js
   |
   v  HTTP
server.mjs (Node): serves files from the repo root
```

## Parts

| Part | Does | File |
|------|------|------|
| File server | Returns the requested file, `index.html` for a folder, else 404 | `server.mjs:9` |
| Page | An empty `<main id="app">` that loads the script | `index.html:10` |
| Page script | Sets the browser tab title | `src/main.js:3` |
| Greeting | Pure function that returns the name it gets | `src/greeting.js:1` |

## Request path
1. The browser asks for `/`; the server reads `index.html` (`server.mjs:11`).
2. The page loads `src/main.js` as a module (`index.html:7`).
3. The script sets the title to "Starter" (`src/main.js:3`).

## Constraints
- No framework, router, state or API: the server only returns files.
- No bundler: imports must be relative paths with `.js` (`src/main.js:1`).
- Content types are a fixed list (`server.mjs:6`): add one before serving a new kind of file.

## Error handling
- A missing file gives 404 (`server.mjs:16`).

---

*Architecture analysis: 2026-12-09*
