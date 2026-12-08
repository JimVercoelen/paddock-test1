# Trips

A small web page for the phone: friends on a weekend trip note who paid what and see who owes whom.
It runs entirely in the browser; the trip is saved in that browser's own storage.

- `index.html`, `css/style.css`: the page and its look.
- `js/trip.js`: the trip's rules and saving (no screen code).
- `js/app.js`: the screens.

Run it locally: see `.paddock/RUNNING.md`.

Live at https://jimvercoelen.github.io/paddock-test1/: every push to `main` runs `npm test` and, when it passes, publishes `index.html`, `css/` and `js/` to GitHub Pages (`.github/workflows/pages.yml`).

// Changed on main by the live run to cause a conflict.
