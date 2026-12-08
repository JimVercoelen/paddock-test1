commit: 67e68c9
last_mapped_commit: 67e68c95bdca642dc70439e85448c24d24b1294e
Trips: a static phone web page where friends on a trip note who paid what and see who owes whom.
Plain JavaScript modules, no framework, no build, no backend.
`js/trip.js` holds the rules (no DOM); `js/app.js` draws the screens.
The trip is saved in the browser's local storage; money is whole cents.
Tests use Node's built-in runner; GitHub Actions tests, then publishes to GitHub Pages.

- `STACK.md`: languages, runtime, how to run, build and deploy
- `INTEGRATIONS.md`: no outside services; storage, CI and hosting
- `ARCHITECTURE.md`: layers, data flow, constraints
- `STRUCTURE.md`: folders and where new code goes
- `CONVENTIONS.md`: style and patterns to follow
- `TESTING.md`: tests, CI, screen checks, what's missing
- `CONCERNS.md`: risks and gaps
- `DATA.md`: the saved trip and how it is stored
- `DESIGN.md`: colours, fonts, components, icons, layout
