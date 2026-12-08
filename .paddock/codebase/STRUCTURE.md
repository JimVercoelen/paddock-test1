# Codebase Structure

**Analysis Date:** 2026-12-08

## Directory Layout
```
./
├── index.html            # the page; loads css and js/app.js
├── css/style.css         # the whole look (tokens in :root)
├── js/
│   ├── trip.js           # rules, saving, balances (no DOM)
│   └── app.js            # screens and state
├── test/
│   ├── trip.test.js      # unit tests of js/trip.js
│   └── trip-flow.test.js # whole-trip scenarios plus CSS/HTML checks
├── .github/workflows/pages.yml  # tests, then publish to Pages
├── .paddock/             # RUNNING.md, run.json, codebase map
├── package.json          # test script only
└── README.md
```

## Where to Add New Code
- Business rule, sum or saving: `js/trip.js`, with tests in `test/trip.test.js`
- New screen or UI part: `js/app.js` (a `render…` function plus a case in `render()` at `:515`)
- Styling: `css/style.css`, reusing the `:root` tokens
- A new file that must go online: also add it to the `cp -r` line in `.github/workflows/pages.yml:45`

## Naming
- Files: lowercase, short (`trip.js`); tests `*.test.js` in `test/`
- CSS classes: kebab-case (`list-row`, `green-card`)

## Special Directories
- `.paddock/`: Paddock's own files, committed
- `_site/`: created only inside CI, never committed

---
*Structure analysis: 2026-12-08*
