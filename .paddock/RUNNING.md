# Running the Trips page

A plain static page: no install, no build.

- Start: `python3 -m http.server 8080 --bind 127.0.0.1` in the repo root, then open http://127.0.0.1:8080.
- It must be served over http: the browser won't load its modules from a `file://` address.
- The trip is saved in the browser's local storage under `trips.trip`. Clear site data to start over.

## Before the first run

Nothing.
