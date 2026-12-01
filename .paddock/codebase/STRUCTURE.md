# Codebase Structure

**Analysis Date:** 2026-12-01

## Directory Layout

```
paddock-test1/
├── .paddock/codebase/   # This code map
├── rides.js             # Ride log logic, no DOM (window.RideLog / module.exports)
├── test/
│   └── rides.test.js    # Its own tests (node:test)
├── package.json         # npm test, no dependencies
└── README.md            # Repo description
```

## Special Directories

**`.paddock/codebase/`:**
- Purpose: Paddock's code map of main
- Generated: Yes (by Paddock's scan)
- Committed: Yes

## Where to Add New Code

- Logic without the DOM: `rides.js` (or a new root-level script in the same wrapper style).
- Page code and markup: root-level `index.html`, `styles.css`, `app.js` (planned in RIDE-3).
- Tests: `test/*.test.js`.

---

*Structure analysis: 2026-12-01 (updated by RIDE-2)*
