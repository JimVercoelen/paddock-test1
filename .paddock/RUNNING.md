# Running the Trips page

## Before the first run

- Node 24 (see `.nvmrc`), then `npm ci` in the repo root.

## Run

- `npm run dev`: the page at http://localhost:5173/ (no env vars, no server, no database).
- The trip is saved in the browser's local storage under `trips.trip.v1`; clear it in the browser's dev tools to start fresh.

## Checks

- `npm test`: its own tests (Vitest, jsdom).
- `npm run build`: type check and the built page in `dist/` (base `/paddock-test1/` for GitHub Pages).
