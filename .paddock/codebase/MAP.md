commit: f3dfa8c
last_mapped_commit: f3dfa8c1bf0e5515d3bb3edc94efc8bb207eccdf
# Code map: JimVercoelen/paddock-test1

Ride log: a single static web page to log motorcycle rides (date, km, optional note), list them newest first with the total, and delete them.
Plain HTML, CSS and ES5 JavaScript; no build, no server, no runtime dependencies; opens straight from `index.html`.
`rides.js` holds all logic (pure, storage injected); `app.js` is the DOM layer; data lives in `localStorage` key `rideLog.rides.v1`.
Unit tests use Node's built-in runner (`test/`), e2e tests use Playwright in Chromium (`e2e/`); GitHub Actions runs both on every PR.
Work lands as `RIDE-n` PRs into a `release/*` branch, then to `main`.

## Documents

- `STACK.md`: languages, runtimes, tools, how to open the page and run the tests
- `INTEGRATIONS.md`: browser APIs used, CI; no outside services
- `ARCHITECTURE.md`: logic vs UI layers, add/delete/other-tab flows, constraints
- `STRUCTURE.md`: files and folders, where new code goes
- `CONVENTIONS.md`: ES5 browser code, result objects, copy in `app.js`, commit naming
- `TESTING.md`: unit (node:test) and e2e (Playwright) patterns, CI, what's missing
- `CONCERNS.md`: storage format fragility, no lint, no backup
- `DATA.md`: the ride shape in localStorage, versioning, who reads and writes
