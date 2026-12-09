# Architecture

**Analysis Date:** 2026-12-09

## Overview
A static page served by a small Node file server.

| Part | Does | File |
|------|------|------|
| Server | Reads files from the repo root and returns them | `server.mjs:9` |
| Page | Empty `<main id="app">`, loads the script | `index.html:10` |
| Script | Sets the tab title | `src/main.js:3` |
| Greeting | Pure function that builds the title text | `src/greeting.js:1` |

## Request flow
1. The browser asks for `/`; a path ending in `/` gets its `index.html` (`server.mjs:11`).
2. The server picks the content type from the extension (`server.mjs:6`); a missing file is a 404 (`server.mjs:17`).
3. The page loads `src/main.js` as a module (`index.html:7`).
4. `main.js` calls `greeting('Starter')` and sets `document.title` (`src/main.js:3`).

## Patterns to follow
- Keep logic in pure modules under `src/` (like `src/greeting.js`) so it can be unit tested.
- Keep DOM work in `src/main.js`.
- A new file type needs an entry in `types` (`server.mjs:6`), or it is sent as `application/octet-stream`.

## State, errors, sign-in
- No state, no sign-in.
- File read errors become a 404 (`server.mjs:16`).
