# Architecture

**Analysis Date:** 2026-12-18

## Overview

A static page served by a small Node file server. All behaviour runs in the browser.

```text
browser: index.html -> src/main.js -> src/greeting.js
              ▲
              │ HTTP
server.mjs: serves files from the repo root
```

## Components

| Component | Responsibility | File |
|-----------|----------------|------|
| File server | Serves files, `/` gives `index.html`, else 404 | `server.mjs:9-20` |
| Page | Empty `<main id="app">` | `index.html:10` |
| Entry script | Sets the page title | `src/main.js:3` |
| Greeting | Pure function returning the name | `src/greeting.js:1` |

## Request path

1. Browser asks for `/`; the server returns `index.html` (`server.mjs:11`)
2. The page loads `src/main.js` (`index.html:7`)
3. `main.js` sets `document.title = greeting('Starter')` (`src/main.js:3`)

## Constraints

- No framework, bundler or build: imports are relative and include `.js` (`src/main.js:1`)
- A new file type needs a content type in `server.mjs:6`
- No state, no backend logic, no data

## Error handling

- Missing file: 404 `Not found` (`server.mjs:16-19`)
