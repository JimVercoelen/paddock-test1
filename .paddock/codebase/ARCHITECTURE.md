# Architecture

**Analysis Date:** 2026-12-10

## Overview

A static page served by a small Node server. All logic runs in the browser.

```text
Browser ──GET──▶ server.mjs ──reads──▶ index.html, src/*.js
```

## Components

| Component | Responsibility | File |
|-----------|----------------|------|
| Server | Serves any file under the repo root | `server.mjs:9` |
| Page | Empty `<main id="app">` | `index.html:10` |
| Page script | Sets the tab title | `src/main.js:3` |
| Greeting | Pure function, returns the name it gets | `src/greeting.js:1` |

## Flow: opening the page

1. A path ending in `/` resolves to `index.html` (`server.mjs:11`)
2. The server picks the content type from the extension, 404 if the file can't be read (`server.mjs:6`, `server.mjs:16`)
3. The browser loads `src/main.js` as a module (`index.html:7`)
4. `main.js` sets `document.title` to `greeting('Starter')` (`src/main.js:3`)

## Constraints

- No build step: browser code must run as written; imports are relative paths with `.js` (`src/main.js:1`)
- Packages from `node_modules` can't be imported by name in the browser
- A new file type needs an entry in the server's type list (`server.mjs:6`)
- No state, routing or API

---

*Architecture analysis: 2026-12-10*
