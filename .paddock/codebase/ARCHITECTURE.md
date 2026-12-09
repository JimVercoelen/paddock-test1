# Architecture

**Analysis Date:** 2026-12-09

## Overview
A static page served by a small Node file server.

| Part | Does | File |
|------|------|------|
| Server | Reads files from the repo root and returns them | `server.mjs:9` |
| Page | Empty `<main id="app">`, loads the script | `index.html:10` |
| Script | Starts the router and picks the screen | `src/main.js:10` |
| Router | Reads the address after `#` (`#/`, `#/new`, `#/trip/<id>`) | `src/router.js:2` |
| Screens | Trips list, New trip, Trip: each builds its DOM into `#app` | `src/screens/` |
| Store | All trips as one JSON value in `localStorage` (`trips.v1`) | `src/store.js:2` |
| Styles | The agreed look and shared parts | `src/styles.css` |

## Request flow
1. The browser asks for `/`; a path ending in `/` gets its `index.html` (`server.mjs:11`).
2. The server picks the content type from the extension (`server.mjs:6`); a missing file is a 404 (`server.mjs:17`).
3. The page loads `src/main.js` as a module (`index.html:7`).
4. `main.js` starts the router, which renders the screen for the current hash and again on every `hashchange` (`src/router.js:14`); an unknown route or trip falls back to `#/`.

## Patterns to follow
- Keep logic in pure modules under `src/` (like `src/newTripCheck.js`) so it can be unit tested.
- Keep DOM work in `src/screens/`, built with `h()` (`src/dom.js:2`).
- Use hash routes: the server answers 404 for any path that is not a file.
- A new file type needs an entry in `types` (`server.mjs:6`), or it is sent as `application/octet-stream`.

## State, errors, sign-in
- State: trips in `localStorage` under `trips.v1`; a missing or unreadable value starts as an empty list (`src/store.js`). No sign-in.
- File read errors become a 404 (`server.mjs:16`).
