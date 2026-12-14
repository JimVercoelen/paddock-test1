# Architecture

**Analysis Date:** 2026-12-14

## System Overview

```text
Browser ── GET ──> server.mjs ── reads ──> files in the repo folder
   └─ runs index.html → src/main.js → src/greeting.js
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Server | Serves any file under the repo folder, else 404 | `server.mjs:9` |
| Page | An empty `<main id="app">` | `index.html:10` |
| Entry script | Sets the tab title | `src/main.js:3` |
| Greeting | Returns the name it gets | `src/greeting.js:1` |

## Data Flow
1. The browser asks for `/`; a path ending in `/` gets `index.html` (`server.mjs:11`)
2. The content type comes from the extension (`server.mjs:6`)
3. `index.html` loads `src/main.js` (`index.html:7`)
4. `main.js` sets `document.title` (`src/main.js:3`)

**State:** none.

## Constraints
- No build step: browser imports need relative paths with the `.js` extension (`src/main.js:1`)
- A new file type needs its content type in `server.mjs:6`

## Error Handling
- A file that can't be read answers 404 (`server.mjs:16`)

---

*Architecture analysis: 2026-12-14*
