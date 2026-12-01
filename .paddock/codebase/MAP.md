commit: 2010627
last_mapped_commit: 2010627969a08373c9fa3cbab035dd699f73b6d1
# Code map: JimVercoelen/paddock-test1

paddock-test1 holds a small ride log in plain JavaScript with no build step.
`rides.js` is the logic (no DOM), loadable as a browser script (`window.RideLog`) and as a Node module.
Its tests run with `npm test` (Node's built-in runner, no dependencies).
The page itself (`index.html`, `styles.css`, `app.js`) is not built yet.

## Documents
- `STACK.md`: languages, runtime, how to run the tests.
- `INTEGRATIONS.md`: outside services, auth, env var names (none).
- `ARCHITECTURE.md`: main parts and how they talk.
- `STRUCTURE.md`: folders and where new code goes.
- `CONVENTIONS.md`: code style and patterns.
- `TESTING.md`: test layers, commands, CI, and what is missing.
- `CONCERNS.md`: risks and tech debt.
- `DATA.md`: data model and storage (localStorage).
