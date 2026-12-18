# Architecture

**Analysis Date:** 2026-12-19

## System Overview

```text
Browser: index.html → src/main.js → src/greeting.js
              ▲ static files over HTTP
Node:    server.mjs (serves the repo root)
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Server | Serves files from the repo root, 404 otherwise | `server.mjs` |
| Page | One empty `<main id="app">` | `index.html` |
| Entry script | Sets the page title | `src/main.js` |
| Greeting | Pure function returning the name | `src/greeting.js` |

## Data Flow

1. A request reaches `server.mjs:9`; a path ending in `/` gets `index.html` (`server.mjs:11`)
2. The page loads `src/main.js` as a module (`index.html:7`)
3. `src/main.js:3` sets `document.title` from `greeting('Starter')`

**State:** none.

## Architectural Constraints

- No bundler: imports need relative paths with the `.js` extension (`src/main.js:1`)
- A new file type needs its content type in `server.mjs:6`, else it is served as `application/octet-stream`

## Error Handling

- Any read failure answers 404 (`server.mjs:16-19`)

---

*Architecture analysis: 2026-12-19*
